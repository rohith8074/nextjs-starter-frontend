export type NodeType = "agent" | "conditional" | "router" | "api_call" | "default_inputs" | "a2a";

export interface WorkflowNodeConfig {
  agentName?: string;
  systemPrompt?: string;
  tools?: string[];
  condition?: string;
  routes?: string[];
  endpoint?: string;
  method?: "GET" | "POST" | "PUT" | "DELETE";
  headers?: Record<string, string>;
  parameters?: Record<string, string>;
}

export interface WorkflowNode {
  id: string;
  type: NodeType;
  label: string;
  position: { x: number; y: number };
  config: WorkflowNodeConfig;
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
}

export interface AgentFiles {
  yaml: string;
  skills: string;
}

export interface WorkflowDefinition {
  id?: string;
  name: string;
  description: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  agentFiles: Record<string, AgentFiles>;
  sessionId: string;
  status: "draft" | "active";
  createdAt?: Date;
  updatedAt?: Date;
}

export type ConversationPhase = "discovery" | "design" | "generation" | "testing";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export interface WorkflowSession {
  sessionId: string;
  workflowId?: string;
  phase: ConversationPhase;
  scopeContent?: string;
  requirements?: string;
  design?: string;
  messages: ChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}

export type JobStatus = "pending" | "processing" | "complete" | "error";

export interface JobResult {
  response: string;
  workflow?: WorkflowDefinition;
  phaseTransition?: ConversationPhase;
}

export interface WorkflowJob {
  id: string;
  status: JobStatus;
  step: string;
  result?: JobResult;
  error?: string;
  createdAt: Date;
}
