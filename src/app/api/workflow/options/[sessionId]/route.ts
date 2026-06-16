import { NextResponse } from "next/server";
import { getSession } from "@/lib/workflow/db";
import { WorkflowDefinition } from "@/lib/workflow/types";

// ── JSON helpers (same normalisation as chat/route.ts) ──────────────────────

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
  return s.replace(/\/\/[^\n]*/g, "").replace(/,(\s*[}\]])/g, "$1");
}

const VALID_NODE_TYPES = new Set(["agent","conditional","router","api_call","default_inputs","a2a"]);

function normaliseNode(n: Record<string, unknown>, idx: number): WorkflowDefinition["nodes"][number] {
  const pos = n.position as { x: number; y: number } | undefined;
  const rawType = (n.type as string) ?? "agent";
  return {
    id:       (n.id as string) ?? `node-${idx + 1}`,
    type:     (VALID_NODE_TYPES.has(rawType) ? rawType : "agent") as WorkflowDefinition["nodes"][number]["type"],
    label:    (n.label as string) ?? `Node ${idx + 1}`,
    position: pos ?? { x: ((n.x as number) ?? 0) * 1, y: ((n.y as number) ?? 0) * 1 },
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

function parseOption(text: string, sessionId: string, marker: string, optionNum: number): WorkflowDefinition | undefined {
  const raw = extractJsonBlock(text, marker);
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(cleanJson(raw));
    const rawNodes: Record<string, unknown>[] = Array.isArray(parsed.nodes) ? parsed.nodes : [];
    const rawEdges: Record<string, unknown>[] = Array.isArray(parsed.edges) ? parsed.edges : [];
    const nodes = rawNodes.map((n, i) => normaliseNode(n, i));
    const validIds = new Set(nodes.map(n => n.id));
    const edges = rawEdges
      .map((e, i) => normaliseEdge(e, i))
      .filter(e => e.source && e.target && validIds.has(e.source) && validIds.has(e.target));
    if (nodes.length === 0) return undefined;
    return {
      name:        (parsed.name as string)        ?? `Option ${optionNum}`,
      description: (parsed.description as string) ?? "",
      nodes, edges,
      agentFiles:  {},
      sessionId,
      status:      "draft",
    };
  } catch { return undefined; }
}

// ── GET /api/workflow/options/[sessionId] ─────────────────────────────────────

export async function GET(_: Request, { params }: { params: Promise<{ sessionId: string }> }) {
  try {
    const { sessionId } = await params;
    const session = await getSession(sessionId);

    if (!session?.design) return NextResponse.json({ options: [] });

    const design = session.design;
    const options = [
      parseOption(design, sessionId, "WORKFLOW_OPTION_1:", 1),
      parseOption(design, sessionId, "WORKFLOW_OPTION_2:", 2),
      parseOption(design, sessionId, "WORKFLOW_OPTION_3:", 3),
    ].filter((o): o is WorkflowDefinition => o !== undefined);

    return NextResponse.json({ options });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
