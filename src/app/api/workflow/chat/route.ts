import {
  getOrCreateSession, updateSessionPhase, saveRequirements,
  saveDesign, saveScopeContent, addMessage, getRecentMessages,
  saveWorkflow, linkWorkflowToSession, saveAuditLog, upsertDraftWorkflow,
} from "@/lib/workflow/db";
import {
  callAgent, AGENT_IDS,
  buildOrchestratorMessage, buildRequirementsMessage,
  buildArchitectMessage, buildCriticMessage,
  buildGeneratorMessage, buildTestRunnerMessage,
} from "@/lib/workflow/lyzr";
import { WorkflowDefinition } from "@/lib/workflow/types";

interface WorkflowSnapshot {
  name: string;
  nodes: { id: string; type: string; label: string; config: Record<string, unknown> }[];
  edges: { id: string; source: string; target: string }[];
}

export async function POST(req: Request) {
  const { message, sessionId, scopeContent, workflowSnapshot } = await req.json() as {
    message: string;
    sessionId: string;
    scopeContent?: string;
    workflowSnapshot?: WorkflowSnapshot;
  };

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      function emit(type: string, data: unknown) {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type, data })}\n\n`));
        } catch { /* controller already closed */ }
      }

      try {
        await runOrchestration(emit, message, sessionId, scopeContent, workflowSnapshot);
      } catch (e) {
        emit("error", String(e));
      } finally {
        try { controller.close(); } catch { /* already closed */ }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

// Wraps callAgent — emits phase events + persists to audit log
async function timedAgent(
  emit: (type: string, data: unknown) => void,
  agentName: string,
  agentId: string,
  sessionId: string,
  message: string
): Promise<string> {
  emit("phase", `Calling ${agentName}…`);
  const start = Date.now();
  try {
    const result = await callAgent(agentId, sessionId, message);
    const ms = Date.now() - start;
    emit("phase", `${agentName} → done (${ms}ms)`);
    await saveAuditLog({ sessionId, type: "agent_call", agentName, durationMs: ms, timestamp: new Date() });
    return result;
  } catch (e) {
    await saveAuditLog({ sessionId, type: "error", agentName, error: String(e), durationMs: Date.now() - start, timestamp: new Date() });
    throw e;
  }
}

async function runOrchestration(
  emit: (type: string, data: unknown) => void,
  userMessage: string,
  sessionId: string,
  scopeContent?: string,
  workflowSnapshot?: WorkflowSnapshot
) {
  emit("phase", "Loading session…");
  const session = await getOrCreateSession(sessionId);

  if (scopeContent && !session.scopeContent) {
    await saveScopeContent(sessionId, scopeContent);
    session.scopeContent = scopeContent;
  }

  const scope = scopeContent || session.scopeContent || "";
  const recentMsgs = await getRecentMessages(sessionId, 6);
  const history = recentMsgs.map((m) => `${m.role}: ${m.content}`).join("\n");

  // Append current canvas state so agent understands user's manual edits
  let contextualMessage = userMessage;
  if (workflowSnapshot && workflowSnapshot.nodes.length > 0) {
    const nodeList = workflowSnapshot.nodes.map((n) => `  - ${n.id} [${n.type}]: ${n.label}`).join("\n");
    const edgeList = workflowSnapshot.edges.map((e) => `  - ${e.source} → ${e.target}`).join("\n");
    contextualMessage += `\n\n[Current canvas state: "${workflowSnapshot.name}" with ${workflowSnapshot.nodes.length} nodes and ${workflowSnapshot.edges.length} edges]\nNodes:\n${nodeList}\nEdges:\n${edgeList}`;
  }

  await addMessage(sessionId, { role: "user", content: userMessage, timestamp: new Date() });

  let response = "";
  let workflow: WorkflowDefinition | undefined;
  let workflowOptions: WorkflowDefinition[] = [];
  let nextPhase = session.phase;

  switch (session.phase) {
    // ── DISCOVERY ──────────────────────────────────────────────────────
    case "discovery": {
      const msg = buildRequirementsMessage(scope, contextualMessage, history);
      response = await timedAgent(emit, "Requirements Agent", AGENT_IDS.requirements, `req-${sessionId}`, msg);

      if (response.includes("[REQUIREMENTS_COMPLETE]")) {
        await saveRequirements(sessionId, response);
        await updateSessionPhase(sessionId, "design");
        await saveAuditLog({ sessionId, type: "phase_transition", phase: "discovery", toPhase: "design", timestamp: new Date() });
        emit("phase", "Phase transition: discovery → design");
        nextPhase = "design";

        const archMsg = buildArchitectMessage(response, scope, "");
        const archResponse = await timedAgent(emit, "Workflow Architect", AGENT_IDS.architect, `arch-${sessionId}`, archMsg);

        const critMsg = buildCriticMessage(archResponse, response);
        const critResponse = await timedAgent(emit, "Critic Agent", AGENT_IDS.critic, `crit-${sessionId}`, critMsg);

        await saveDesign(sessionId, archResponse);
        response = `Requirements confirmed.\n\n${archResponse}\n\n**Critic Review:**\n${critResponse}`;

        // Parse all options; save/upsert option 1 as draft
        workflowOptions = parseAllWorkflowOptions(archResponse, sessionId);
        if (workflowOptions.length > 0) {
          emit("phase", `Saving ${workflowOptions.length} workflow option(s) to database…`);
          const draftId = await upsertDraftWorkflow(sessionId, workflowOptions[0]);
          await linkWorkflowToSession(sessionId, draftId);
          workflowOptions[0].id = draftId;
          workflow = workflowOptions[0];
        }

        if (!critResponse.includes("NEEDS_REVISION")) {
          await updateSessionPhase(sessionId, "generation");
          await saveAuditLog({ sessionId, type: "phase_transition", phase: "design", toPhase: "generation", timestamp: new Date() });
          emit("phase", "Phase transition: design → generation");
          nextPhase = "generation";
        }
      }
      break;
    }

    // ── DESIGN ─────────────────────────────────────────────────────────
    case "design": {
      const archMsg = buildArchitectMessage(session.requirements ?? "", scope, contextualMessage);
      const archResponse = await timedAgent(emit, "Workflow Architect", AGENT_IDS.architect, `arch-${sessionId}`, archMsg);

      const critMsg = buildCriticMessage(archResponse, session.requirements ?? "");
      const critResponse = await timedAgent(emit, "Critic Agent", AGENT_IDS.critic, `crit-${sessionId}`, critMsg);

      await saveDesign(sessionId, archResponse);
      response = `${archResponse}\n\n**Critic:**\n${critResponse}`;

      // Parse all options; save/upsert option 1 as draft
      workflowOptions = parseAllWorkflowOptions(archResponse, sessionId);
      if (workflowOptions.length > 0) {
        emit("phase", `Saving ${workflowOptions.length} workflow option(s) to database…`);
        const draftId = await upsertDraftWorkflow(sessionId, workflowOptions[0]);
        await linkWorkflowToSession(sessionId, draftId);
        workflowOptions[0].id = draftId;
        workflow = workflowOptions[0];
      }

      const userApproved = /approve|looks good|generate|proceed|yes|go ahead/i.test(contextualMessage);
      if (userApproved || !critResponse.includes("NEEDS_REVISION")) {
        await updateSessionPhase(sessionId, "generation");
        await saveAuditLog({ sessionId, type: "phase_transition", phase: "design", toPhase: "generation", timestamp: new Date() });
        emit("phase", "Phase transition: design → generation");
        nextPhase = "generation";
      }
      break;
    }

    // ── GENERATION ─────────────────────────────────────────────────────
    case "generation": {
      const isUiEdit = userMessage.startsWith("UI_EDIT:");
      const genMsg = buildGeneratorMessage(
        session.design ?? "", "",
        session.requirements ?? "",
        isUiEdit ? contextualMessage : undefined
      );
      const genResponse = await timedAgent(emit, "Generator Agent", AGENT_IDS.generator, `gen-${sessionId}`, genMsg);

      workflow = parseWorkflowFromResponse(genResponse, sessionId);
      if (workflow) {
        const wfId = await saveWorkflow(workflow);
        await linkWorkflowToSession(sessionId, wfId);
        workflow.id = wfId;
        await updateSessionPhase(sessionId, "testing");
        await saveAuditLog({
          sessionId, type: "workflow_generated",
          details: `${workflow.nodes.length} nodes, ${workflow.edges.length} edges`,
          timestamp: new Date(),
        });
        await saveAuditLog({ sessionId, type: "phase_transition", phase: "generation", toPhase: "testing", timestamp: new Date() });
        emit("phase", `Workflow generated — ${workflow.nodes.length} nodes, ${workflow.edges.length} edges`);
        emit("phase", "Phase transition: generation → testing");
        nextPhase = "testing";
      }
      response = genResponse;
      break;
    }

    // ── TESTING ────────────────────────────────────────────────────────
    case "testing": {
      const currentSession = await getOrCreateSession(sessionId);
      const workflowJson = currentSession.design ?? "{}";
      const testMsg = buildTestRunnerMessage(workflowJson, "{}", contextualMessage);
      response = await timedAgent(emit, "Test Runner", AGENT_IDS.testRunner, `test-${sessionId}`, testMsg);
      break;
    }

    // ── ORCHESTRATOR ───────────────────────────────────────────────────
    default: {
      const orchMsg = buildOrchestratorMessage(
        session.phase, scope, session.requirements ?? "",
        session.design ?? "", userMessage, history
      );
      response = await timedAgent(emit, "Chief Orchestrator", AGENT_IDS.orchestrator, `orch-${sessionId}`, orchMsg);
    }
  }

  await addMessage(sessionId, { role: "assistant", content: response, timestamp: new Date() });

  emit("done", {
    response,
    workflow,
    options: workflowOptions.length > 0 ? workflowOptions : undefined,
    phaseTransition: nextPhase !== session.phase ? nextPhase : undefined,
  });
}

// Extract the first JSON object after a given keyword marker
function extractJsonBlock(text: string, marker: string): string | null {
  const idx = text.indexOf(marker);
  if (idx === -1) return null;
  const after = text.slice(idx + marker.length).trimStart();
  // Grab everything from first '{' to matching '}'
  const start = after.indexOf("{");
  if (start === -1) return null;
  let depth = 0, i = start;
  for (; i < after.length; i++) {
    if (after[i] === "{") depth++;
    else if (after[i] === "}") { depth--; if (depth === 0) break; }
  }
  return after.slice(start, i + 1);
}

// Strip JS-style // comments and trailing commas so the LLM's JSON parses cleanly
function cleanJson(s: string): string {
  return s
    .replace(/\/\/[^\n]*/g, "")        // remove // comments
    .replace(/,(\s*[}\]])/g, "$1");    // remove trailing commas
}

const VALID_NODE_TYPES = new Set(["agent","conditional","router","api_call","default_inputs","a2a"]);

// Normalise a single node from either architect or generator format
function normaliseNode(n: Record<string, unknown>, idx: number): WorkflowDefinition["nodes"][number] {
  const pos = (n.position as { x: number; y: number } | undefined);
  const rawType = (n.type as string) ?? "agent";
  return {
    id:       (n.id as string)    ?? `node-${idx + 1}`,
    type:     (VALID_NODE_TYPES.has(rawType) ? rawType : "agent") as WorkflowDefinition["nodes"][number]["type"],
    label:    (n.label as string) ?? (n.id as string) ?? `Node ${idx + 1}`,
    position: pos ?? { x: (n.x as number ?? 0), y: (n.y as number ?? 0) },
    config:   (n.config as Record<string, unknown>) ?? {},
  };
}

// Normalise a single edge from either format (from/to or source/target)
function normaliseEdge(e: Record<string, unknown>, idx: number): WorkflowDefinition["edges"][number] {
  return {
    id:     (e.id as string)     ?? `e${idx}`,
    source: (e.source as string) ?? (e.from as string) ?? "",
    target: (e.target as string) ?? (e.to   as string) ?? "",
  };
}

// Parse a workflow from a specific marker in the response text
function extractWorkflowFromMarker(
  response: string,
  sessionId: string,
  marker: string,
  isDraft = false
): WorkflowDefinition | undefined {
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
      name:        (parsed.name as string)        ?? "Generated Workflow",
      description: (parsed.description as string) ?? "",
      nodes,
      edges,
      agentFiles:  {},
      sessionId,
      status: isDraft ? "draft" : "draft",
    };
  } catch {
    return undefined;
  }
}

// Parse all WORKFLOW_OPTION_N blocks from an architect response
function parseAllWorkflowOptions(response: string, sessionId: string): WorkflowDefinition[] {
  return (["WORKFLOW_OPTION_1:", "WORKFLOW_OPTION_2:", "WORKFLOW_OPTION_3:"] as const)
    .map(m => extractWorkflowFromMarker(response, sessionId, m, true))
    .filter((wf): wf is WorkflowDefinition => wf !== undefined);
}

// Parse the first matching workflow from a response (generator uses WORKFLOW_JSON)
function parseWorkflowFromResponse(
  response: string,
  sessionId: string,
  isDraft = false
): WorkflowDefinition | undefined {
  for (const m of ["WORKFLOW_JSON:", "WORKFLOW_OPTION_1:", "WORKFLOW_OPTION_2:", "WORKFLOW_OPTION_3:"]) {
    const wf = extractWorkflowFromMarker(response, sessionId, m, isDraft);
    if (wf) {
      // Extract AGENT_FILES block (only present in Generator output)
      const agentFiles: Record<string, { yaml: string; skills: string }> = {};
      const filesMatch = response.match(/AGENT_FILES:([\s\S]*?)$/);
      if (filesMatch) {
        const nodeBlocks = filesMatch[1].matchAll(
          /^([\w-]+):\s*\n\s*agent\.yaml:\s*\|\n([\s\S]*?)^\s*skills\.md:\s*\|\n([\s\S]*?)(?=^[\w-]+:|$)/gm
        );
        for (const block of nodeBlocks) {
          agentFiles[block[1]] = { yaml: block[2].trim(), skills: block[3].trim() };
        }
      }
      wf.agentFiles = agentFiles;
      return wf;
    }
  }
  return undefined;
}
