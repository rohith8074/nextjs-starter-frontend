import clientPromise, { dbName } from "@/lib/mongodb";
import { WorkflowSession, WorkflowDefinition, ChatMessage, ConversationPhase } from "./types";

// ── workflow_chat collection ──────────────────────────────────────────────────

export interface WorkflowChatMessage {
  sessionId: string;
  role: "user" | "assistant";
  content: string;
  phase: ConversationPhase;
  timestamp: Date;
}

export async function saveChatMessage(msg: WorkflowChatMessage) {
  const c = await col("workflow_chat");
  await c.insertOne(msg);
}

export async function getChatHistory(sessionId: string): Promise<WorkflowChatMessage[]> {
  const c = await col("workflow_chat");
  return (await c.find({ sessionId }).sort({ timestamp: 1 }).toArray()) as unknown as WorkflowChatMessage[];
}

async function col(name: string) {
  const client = await clientPromise;
  return client.db(dbName).collection(name);
}

// ── Sessions ──────────────────────────────────────────────────────────────────

export async function getSession(sessionId: string): Promise<WorkflowSession | null> {
  const c = await col("workflow_sessions");
  return (await c.findOne({ sessionId })) as WorkflowSession | null;
}

export async function getOrCreateSession(sessionId: string): Promise<WorkflowSession> {
  const existing = await getSession(sessionId);
  if (existing) return existing;

  const session: WorkflowSession = {
    sessionId,
    phase: "discovery",
    messages: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const c = await col("workflow_sessions");
  await c.insertOne(session);
  return session;
}

export async function updateSessionPhase(sessionId: string, phase: ConversationPhase) {
  const c = await col("workflow_sessions");
  await c.updateOne({ sessionId }, { $set: { phase, updatedAt: new Date() } });
}

export async function saveRequirements(sessionId: string, requirements: string) {
  const c = await col("workflow_sessions");
  await c.updateOne({ sessionId }, { $set: { requirements, updatedAt: new Date() } });
}

export async function saveDesign(sessionId: string, design: string) {
  const c = await col("workflow_sessions");
  await c.updateOne({ sessionId }, { $set: { design, updatedAt: new Date() } });
}

export async function saveScopeContent(sessionId: string, scopeContent: string) {
  const c = await col("workflow_sessions");
  await c.updateOne({ sessionId }, { $set: { scopeContent, updatedAt: new Date() } }, { upsert: true });
}

export async function addMessage(sessionId: string, message: ChatMessage, phase: ConversationPhase = "discovery") {
  // Write to workflow_sessions for orchestration context (embedded array)
  const c = await col("workflow_sessions");
  await c.updateOne(
    { sessionId },
    { $push: { messages: message as never }, $set: { updatedAt: new Date() } }
  );
  // Write to workflow_chat for persistent UI history
  await saveChatMessage({ sessionId, role: message.role, content: message.content, phase, timestamp: message.timestamp });
}

export async function getRecentMessages(sessionId: string, limit = 6): Promise<ChatMessage[]> {
  const session = await getSession(sessionId);
  if (!session) return [];
  return session.messages.slice(-limit);
}

// ── Workflows ─────────────────────────────────────────────────────────────────

export async function saveWorkflow(workflow: WorkflowDefinition): Promise<string> {
  const c = await col("workflow_designs");
  const now = new Date();
  const doc = { ...workflow, createdAt: now, updatedAt: now };
  const result = await c.insertOne(doc);
  return result.insertedId.toString();
}

export async function updateWorkflow(workflowId: string, update: Partial<WorkflowDefinition>) {
  const { ObjectId } = await import("mongodb");
  const c = await col("workflow_designs");
  await c.updateOne({ _id: new ObjectId(workflowId) }, { $set: { ...update, updatedAt: new Date() } });
}

export async function getWorkflow(workflowId: string): Promise<WorkflowDefinition | null> {
  const { ObjectId } = await import("mongodb");
  const c = await col("workflow_designs");
  const doc = await c.findOne({ _id: new ObjectId(workflowId) });
  if (!doc) return null;
  return { ...doc, id: doc._id.toString() } as unknown as WorkflowDefinition;
}

export async function getWorkflowBySessionId(sessionId: string): Promise<WorkflowDefinition | null> {
  const c = await col("workflow_designs");
  const docs = await c.find({ sessionId }).sort({ updatedAt: -1 }).limit(1).toArray();
  if (docs.length === 0) return null;
  const doc = docs[0];
  return { ...doc, id: doc._id.toString() } as unknown as WorkflowDefinition;
}

export async function listWorkflows(): Promise<WorkflowDefinition[]> {
  const c = await col("workflow_designs");
  const docs = await c.find({}).sort({ createdAt: -1 }).limit(50).toArray();
  return docs.map((d) => ({ ...d, id: d._id.toString() })) as unknown as WorkflowDefinition[];
}

export async function deleteWorkflow(workflowId: string) {
  const { ObjectId } = await import("mongodb");
  const c = await col("workflow_designs");
  await c.deleteOne({ _id: new ObjectId(workflowId) });
}

// ── Workflow session link ─────────────────────────────────────────────────────

export async function linkWorkflowToSession(sessionId: string, workflowId: string) {
  const c = await col("workflow_sessions");
  await c.updateOne({ sessionId }, { $set: { workflowId, updatedAt: new Date() } });
}

// Upsert a draft workflow for a session (update existing draft or insert new one)
export async function upsertDraftWorkflow(sessionId: string, workflow: WorkflowDefinition): Promise<string> {
  const c = await col("workflow_designs");
  const now = new Date();
  const existing = await c.findOne({ sessionId, status: "draft" });
  if (existing) {
    await c.updateOne(
      { _id: existing._id },
      { $set: { ...workflow, updatedAt: now } }
    );
    return existing._id.toString();
  }
  const result = await c.insertOne({ ...workflow, createdAt: now, updatedAt: now });
  return result.insertedId.toString();
}

// ── Audit Logs ────────────────────────────────────────────────────────────────

export interface AuditLogEntry {
  sessionId: string;
  type: "agent_call" | "phase_transition" | "workflow_generated" | "error";
  agentName?: string;
  durationMs?: number;
  phase?: string;
  toPhase?: string;
  details?: string;
  error?: string;
  timestamp: Date;
}

export async function saveAuditLog(entry: AuditLogEntry) {
  const c = await col("workflow_audit_logs");
  await c.insertOne(entry);
}

export async function getAuditLogs(sessionId: string): Promise<AuditLogEntry[]> {
  const c = await col("workflow_audit_logs");
  return (await c.find({ sessionId }).sort({ timestamp: 1 }).toArray()) as unknown as AuditLogEntry[];
}
