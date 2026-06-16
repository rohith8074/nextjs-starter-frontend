import { WorkflowJob, JobStatus, JobResult } from "./types";

const jobs = new Map<string, WorkflowJob>();

export function createJob(id: string): WorkflowJob {
  const job: WorkflowJob = {
    id,
    status: "pending",
    step: "Starting...",
    createdAt: new Date(),
  };
  jobs.set(id, job);
  return job;
}

export function updateJob(id: string, update: Partial<{ status: JobStatus; step: string; result: JobResult; error: string }>) {
  const job = jobs.get(id);
  if (!job) return;
  Object.assign(job, update);
  jobs.set(id, job);
}

export function getJob(id: string): WorkflowJob | undefined {
  return jobs.get(id);
}

// Clean up jobs older than 10 minutes
export function purgeOldJobs() {
  const cutoff = Date.now() - 10 * 60 * 1000;
  for (const [id, job] of jobs.entries()) {
    if (job.createdAt.getTime() < cutoff) jobs.delete(id);
  }
}
