import fs from "fs";
import path from "path";

const BASE = process.env.LYZR_API_BASE ?? "https://agent-prod.studio.lyzr.ai";
const API_KEY = process.env.Lyzr_API_KEY ?? "";

export const AGENT_IDS = {
  orchestrator: process.env.Lyzr_Workflow_Orchestrator_Agent_ID ?? "",
  requirements: process.env.Lyzr_Workflow_Requirements_Agent_ID ?? "",
  architect: process.env.Lyzr_Workflow_Architect_Agent_ID ?? "",
  critic: process.env.Lyzr_Workflow_Critic_Agent_ID ?? "",
  generator: process.env.Lyzr_Workflow_Generator_Agent_ID ?? "",
  testRunner: process.env.Lyzr_Workflow_TestRunner_Agent_ID ?? "",
};

export async function callAgent(agentId: string, sessionId: string, message: string): Promise<string> {
  const res = await fetch(`${BASE}/v3/inference/chat/`, {
    method: "POST",
    headers: {
      "x-api-key": API_KEY,
      "Content-Type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({ agent_id: agentId, session_id: sessionId, message }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Lyzr agent call failed (${res.status}): ${err}`);
  }

  const data = await res.json();
  return (data.response as string) ?? "";
}

// Load a skill file and embed it in a message as context
export function loadSkill(agentFolder: string, skillFile: string): string {
  try {
    const p = path.join(process.cwd(), "agents", agentFolder, "skills", `${skillFile}.md`);
    return fs.readFileSync(p, "utf-8");
  } catch {
    return "";
  }
}

// Build a structured message for the Requirements Agent
export function buildRequirementsMessage(scopeContent: string, userMessage: string, previousQuestions: string): string {
  const skill = loadSkill("requirements-agent", "requirements-extraction");
  return `${skill}

---
SCOPE_CONTENT:
${scopeContent}

PREVIOUS_QUESTIONS:
${previousQuestions || "None yet"}

USER_ANSWER:
${userMessage}`;
}

// Build a structured message for the Workflow Architect
export function buildArchitectMessage(requirements: string, scopeContent: string, userNotes: string): string {
  const skill = loadSkill("workflow-architect", "workflow-design");
  return `${skill}

---
REQUIREMENTS_SUMMARY:
${requirements}

SCOPE_CONTENT:
${scopeContent}

USER_NOTES:
${userNotes || "None"}`;
}

// Build a structured message for the Critic
export function buildCriticMessage(workflowDesign: string, requirements: string): string {
  const skill = loadSkill("critic-agent", "workflow-critique");
  return `${skill}

---
WORKFLOW_DESIGN:
${workflowDesign}

REQUIREMENTS_SUMMARY:
${requirements}`;
}

// Build a structured message for the Generator
export function buildGeneratorMessage(approvedDesign: string, critiqueResult: string, requirements: string, uiEdit?: string): string {
  const skill = loadSkill("generator-agent", "workflow-generation");
  return `${skill}

---
APPROVED_DESIGN:
${approvedDesign}

CRITIQUE_RESULT:
${critiqueResult}

REQUIREMENTS_SUMMARY:
${requirements}

UI_EDIT:
${uiEdit || "None"}`;
}

// Build a structured message for the Test Runner
export function buildTestRunnerMessage(workflowJson: string, agentFiles: string, userRequest: string): string {
  const skill = loadSkill("test-runner", "workflow-testing");
  return `${skill}

---
WORKFLOW_JSON:
${workflowJson}

AGENT_FILES:
${agentFiles}

USER_TEST_REQUEST:
${userRequest || "Run a full simulation with realistic dummy data"}`;
}

// Build a structured message for the Orchestrator
export function buildOrchestratorMessage(
  phase: string,
  scopeContent: string,
  requirements: string,
  design: string,
  userMessage: string,
  conversationHistory: string
): string {
  const skill = loadSkill("chief-orchestrator", "orchestration");
  return `${skill}

---
PHASE: ${phase}
SCOPE: ${scopeContent || "Not uploaded yet"}
REQUIREMENTS: ${requirements || "Not gathered yet"}
DESIGN: ${design || "Not designed yet"}
CONVERSATION_HISTORY: ${conversationHistory}
USER_MESSAGE: ${userMessage}`;
}
