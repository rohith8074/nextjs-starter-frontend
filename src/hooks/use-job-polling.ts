"use client";

import { useState, useRef, useCallback } from "react";
import { JobStatus, JobResult } from "@/lib/workflow/types";

interface PollState {
  status: JobStatus | "idle";
  step: string;
  result?: JobResult;
  error?: string;
}

export function useJobPolling(intervalMs = 2000) {
  const [state, setState] = useState<PollState>({ status: "idle", step: "" });
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startPolling = useCallback(
    (jobId: string, onComplete: (result: JobResult) => void, onError?: (err: string) => void) => {
      stopPolling();
      setState({ status: "pending", step: "Starting..." });

      timerRef.current = setInterval(async () => {
        try {
          const res = await fetch(`/api/workflow/job/${jobId}`);
          if (!res.ok) { stopPolling(); return; }

          const data = await res.json() as { status: JobStatus; step: string; result?: JobResult; error?: string };
          setState({ status: data.status, step: data.step, result: data.result, error: data.error });

          if (data.status === "complete") {
            stopPolling();
            if (data.result) onComplete(data.result);
          } else if (data.status === "error") {
            stopPolling();
            onError?.(data.error ?? "Unknown error");
          }
        } catch {
          // network blip — keep polling
        }
      }, intervalMs);
    },
    [intervalMs, stopPolling]
  );

  return { state, startPolling, stopPolling };
}
