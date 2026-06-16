import { NextResponse } from "next/server";
import { getJob, purgeOldJobs } from "@/lib/workflow/job-store";

export async function GET(_: Request, { params }: { params: Promise<{ jobId: string }> }) {
  purgeOldJobs();
  const { jobId } = await params;
  const job = getJob(jobId);
  if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });
  return NextResponse.json({
    status: job.status,
    step: job.step,
    result: job.result,
    error: job.error,
  });
}
