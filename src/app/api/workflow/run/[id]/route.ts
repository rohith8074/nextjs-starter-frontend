import { NextResponse } from "next/server";
import { createJob, updateJob } from "@/lib/workflow/job-store";
import { getWorkflow, getSession } from "@/lib/workflow/db";
import { callAgent, AGENT_IDS, buildTestRunnerMessage } from "@/lib/workflow/lyzr";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { testRequest } = (await req.json().catch(() => ({}))) as { testRequest?: string };

  const workflow = await getWorkflow(id);
  if (!workflow) return NextResponse.json({ error: "Workflow not found" }, { status: 404 });

  const jobId = crypto.randomUUID();
  createJob(jobId);

  runTest(jobId, workflow.sessionId, JSON.stringify(workflow), JSON.stringify(workflow.agentFiles), testRequest ?? "").catch(
    (e) => updateJob(jobId, { status: "error", error: String(e) })
  );

  return NextResponse.json({ jobId });
}

async function runTest(jobId: string, sessionId: string, workflowJson: string, agentFiles: string, userRequest: string) {
  updateJob(jobId, { status: "processing", step: "Generating dummy data..." });
  const msg = buildTestRunnerMessage(workflowJson, agentFiles, userRequest);
  const response = await callAgent(AGENT_IDS.testRunner, `test-run-${sessionId}-${jobId}`, msg);
  updateJob(jobId, { status: "complete", step: "Done", result: { response } });
}
