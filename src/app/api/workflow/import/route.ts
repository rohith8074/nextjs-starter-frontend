import { NextResponse } from "next/server";
import {
  getOrCreateSession, updateSessionPhase, saveDesign,
  addMessage, upsertDraftWorkflow, linkWorkflowToSession,
} from "@/lib/workflow/db";
import { WorkflowDefinition } from "@/lib/workflow/types";

// ── JSON helpers (same as chat/route.ts) ────────────────────────────────────

function extractJsonBlock(text: string, marker: string): string | null {
  const idx = text.indexOf(marker);
  if (idx === -1) return null;
  const after = text.slice(idx + marker.length).trimStart();
  const start = after.indexOf("{");
  if (start === -1) return null;
  let depth = 0, i = start;
  for (; i < after.length; i++) {
    if (after[i] === "{") depth++;
    else if (after[i] === "}") { depth--; if (depth === 0) break; }
  }
  return after.slice(start, i + 1);
}

function cleanJson(s: string): string {
  return s
    .replace(/\/\/[^\n]*/g, "")
    .replace(/,(\s*[}\]])/g, "$1");
}

const VALID_NODE_TYPES = new Set(["agent","conditional","router","api_call","default_inputs","a2a"]);

function normaliseNode(n: Record<string, unknown>, idx: number): WorkflowDefinition["nodes"][number] {
  const pos = n.position as { x: number; y: number } | undefined;
  const rawType = (n.type as string) ?? "agent";
  return {
    id:       (n.id as string) ?? `node-${idx + 1}`,
    type:     (VALID_NODE_TYPES.has(rawType) ? rawType : "agent") as WorkflowDefinition["nodes"][number]["type"],
    label:    (n.label as string) ?? `Node ${idx + 1}`,
    position: pos ?? { x: ((n.x as number) ?? 0), y: ((n.y as number) ?? 0) },
    config:   (n.config as Record<string, unknown>) ?? {},
  };
}

function normaliseEdge(e: Record<string, unknown>, idx: number): WorkflowDefinition["edges"][number] {
  return {
    id:     (e.id as string)     ?? `e${idx}`,
    source: (e.source as string) ?? (e.from as string) ?? "",
    target: (e.target as string) ?? (e.to   as string) ?? "",
  };
}

function parseOption(response: string, sessionId: string, marker: string): WorkflowDefinition | undefined {
  const rawJson = extractJsonBlock(response, marker);
  if (!rawJson) return undefined;
  try {
    const parsed = JSON.parse(cleanJson(rawJson));
    const rawNodes: Record<string, unknown>[] = Array.isArray(parsed.nodes) ? parsed.nodes : [];
    const rawEdges: Record<string, unknown>[] = Array.isArray(parsed.edges) ? parsed.edges : [];
    const nodes = rawNodes.map((n, i) => normaliseNode(n, i));
    const validIds = new Set(nodes.map(n => n.id));
    const edges = rawEdges
      .map((e, i) => normaliseEdge(e, i))
      .filter(e => e.source && e.target && validIds.has(e.source) && validIds.has(e.target));
    if (nodes.length === 0) return undefined;
    return {
      name:        (parsed.name as string) ?? "Imported Workflow",
      description: (parsed.description as string) ?? "",
      nodes, edges,
      agentFiles: {},
      sessionId,
      status: "draft",
    };
  } catch {
    return undefined;
  }
}

// ── POST /api/workflow/import ────────────────────────────────────────────────

export async function POST(req: Request) {
  try {
    const body = await req.json() as {
      architectResponse: string;
      requirements?: string;
      sessionId?: string;
    };

    const sessionId = body.sessionId ?? crypto.randomUUID();
    const architectResponse = body.architectResponse;

    // Ensure session exists
    await getOrCreateSession(sessionId);
    await updateSessionPhase(sessionId, "design");
    await saveDesign(sessionId, architectResponse);

    // Save chat messages
    const now = new Date();
    if (body.requirements) {
      await addMessage(sessionId, {
        role: "user",
        content: body.requirements,
        timestamp: new Date(now.getTime() - 2000),
      }, "design");
    }
    await addMessage(sessionId, {
      role: "assistant",
      content: architectResponse,
      timestamp: now,
    }, "design");

    // Parse all 3 options
    const markers = ["WORKFLOW_OPTION_1:", "WORKFLOW_OPTION_2:", "WORKFLOW_OPTION_3:"] as const;
    const options = markers
      .map(m => parseOption(architectResponse, sessionId, m))
      .filter((wf): wf is WorkflowDefinition => wf !== undefined);

    let workflowId: string | undefined;
    if (options.length > 0) {
      workflowId = await upsertDraftWorkflow(sessionId, options[0]);
      await linkWorkflowToSession(sessionId, workflowId);
      options[0].id = workflowId;
    }

    return NextResponse.json({
      sessionId,
      workflowId,
      optionsParsed: options.length,
      options: options.map(o => ({ name: o.name, nodes: o.nodes.length, edges: o.edges.length })),
      url: `/workflow/${sessionId}`,
    });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
