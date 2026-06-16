import { NextResponse } from "next/server";
import { createJob, updateJob } from "@/lib/workflow/job-store";
import { callAgent, AGENT_IDS, buildTestRunnerMessage } from "@/lib/workflow/lyzr";
import { WorkflowDefinition } from "@/lib/workflow/types";

export async function POST(req: Request) {
  const { workflow, testRequest } = (await req.json().catch(() => ({}))) as {
    workflow?: WorkflowDefinition;
    testRequest?: string;
  };

  if (!workflow || !workflow.nodes?.length) {
    return NextResponse.json({ error: "No workflow provided" }, { status: 400 });
  }

  const jobId = crypto.randomUUID();
  createJob(jobId);

  const sessionId = workflow.sessionId ?? "inline";
  runTest(jobId, sessionId, JSON.stringify(workflow), JSON.stringify(workflow.agentFiles ?? {}), testRequest ?? "")
    .catch((e) => updateJob(jobId, { status: "error", error: String(e) }));

  return NextResponse.json({ jobId });
}

async function runTest(jobId: string, sessionId: string, workflowJson: string, agentFiles: string, userRequest: string) {
  updateJob(jobId, { status: "processing", step: "Running test against workflow…" });
  const msg = buildTestRunnerMessage(workflowJson, agentFiles, userRequest);
  const response = await callAgent(AGENT_IDS.testRunner, `test-run-inline-${sessionId}-${jobId}`, msg);
  updateJob(jobId, { status: "complete", step: "Done", result: { response } });
}
