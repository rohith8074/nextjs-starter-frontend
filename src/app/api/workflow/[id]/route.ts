import { NextResponse } from "next/server";
import { getWorkflow, getWorkflowBySessionId, updateWorkflow, deleteWorkflow } from "@/lib/workflow/db";
import { WorkflowDefinition } from "@/lib/workflow/types";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    // If it looks like a MongoDB ObjectId (24 hex chars), do direct lookup;
    // otherwise treat as a sessionId and find the latest workflow for that session
    const isObjectId = /^[0-9a-f]{24}$/.test(id);
    const workflow = isObjectId
      ? await getWorkflow(id)
      : await getWorkflowBySessionId(id);
    if (!workflow) return NextResponse.json({ workflow: null });
    return NextResponse.json({ workflow });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const update: Partial<WorkflowDefinition> = await req.json();
    await updateWorkflow(id, update);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await deleteWorkflow(id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
