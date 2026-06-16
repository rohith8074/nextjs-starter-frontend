import { NextResponse } from "next/server";
import { listWorkflows, saveWorkflow } from "@/lib/workflow/db";
import { WorkflowDefinition } from "@/lib/workflow/types";

export async function GET() {
  try {
    const workflows = await listWorkflows();
    return NextResponse.json({ workflows });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body: Partial<WorkflowDefinition> = await req.json();
    const workflow: WorkflowDefinition = {
      name: body.name ?? "Untitled Workflow",
      description: body.description ?? "",
      nodes: body.nodes ?? [],
      edges: body.edges ?? [],
      agentFiles: body.agentFiles ?? {},
      sessionId: body.sessionId ?? "",
      status: "draft",
    };
    const id = await saveWorkflow(workflow);
    return NextResponse.json({ id });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
