"use client";

import { useState, useRef, useCallback } from "react";

export interface ActivityEvent {
  action: string;
  icon: string;
  ts: number;
  filePath?: string;
}

export interface JourneyState {
  isRunning: boolean;
  activities: ActivityEvent[];
  output: string;
  error: string | null;
}

/**
 * execute(agentId, inputs) — calls POST /api/skills with the Lyzr agent_id
 * and a message built from the inputs object, then streams SSE back.
 *
 * inputs keys/values are joined into a plain-text message so the agent
 * receives a structured description of what the user provided.
 */
export function useJourneyStream() {
  const [state, setState] = useState<JourneyState>({
    isRunning: false,
    activities: [],
    output: "",
    error: null,
  });
  const cancelledRef = useRef(false);
  const sessionRef   = useRef<string>("");

  const execute = useCallback(async (
    agentId: string,
    inputs: Record<string, unknown>
  ) => {
    cancelledRef.current = false;
    // Persist session_id across calls so the agent keeps conversation context
    if (!sessionRef.current) {
      sessionRef.current = `session-${agentId}-${Date.now()}`;
    }

    setState({ isRunning: true, activities: [], output: "", error: null });

    // Build a readable message from the inputs object
    const message = Object.entries(inputs)
      .filter(([, v]) => v !== "" && v != null)
      .map(([k, v]) => `${k.replace(/_/g, " ")}: ${Array.isArray(v) ? v.join(", ") : v}`)
      .join("\n");

    try {
      const res = await fetch("/api/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agent_id:   agentId,
          session_id: sessionRef.current,
          message,
        }),
      });

      if (!res.body) throw new Error("No response body from /api/skills");

      const reader  = res.body.getReader();
      const decoder = new TextDecoder();
      let   buffer  = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done || cancelledRef.current) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        let currentEvent = "";
        for (const line of lines) {
          if (line.startsWith("event: ")) {
            currentEvent = line.slice(7).trim();
          } else if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (cancelledRef.current) break;

              if (currentEvent === "activity") {
                setState(s => ({ ...s, activities: [...s.activities, data as ActivityEvent] }));
              } else if (currentEvent === "delta") {
                setState(s => ({ ...s, output: s.output + (data.text ?? "") }));
              } else if (currentEvent === "done") {
                setState(s => ({ ...s, isRunning: false }));
              } else if (currentEvent === "error") {
                setState(s => ({ ...s, isRunning: false, error: data.error ?? "Unknown error" }));
              }
            } catch {}
          }
        }
      }
    } catch (err) {
      if (!cancelledRef.current) {
        setState(s => ({ ...s, isRunning: false, error: (err as Error).message }));
      }
    } finally {
      if (!cancelledRef.current) {
        setState(s => ({ ...s, isRunning: false }));
      }
    }
  }, []);

  const loadSampleData = useCallback((activities: ActivityEvent[], output: string) => {
    setState({ isRunning: false, activities, output, error: null });
  }, []);

  const reset = useCallback(() => {
    cancelledRef.current = true;
    sessionRef.current   = "";       // clear session so next run starts fresh
    setState({ isRunning: false, activities: [], output: "", error: null });
  }, []);

  return { state, execute, reset, loadSampleData };
}
