/**
 * POST /api/skills
 *
 * Proxies a skill execution to a Lyzr agent using the stream endpoint
 * (POST /v3/inference/stream/) and re-emits as our SSE format.
 *
 * Body: { agent_id: string, session_id?: string, message: string }
 *
 * Lyzr stream format:  data: <chunk>\n  ...  data: [DONE]\n
 * Our SSE format:
 *   event: activity  data: { action, icon, ts }
 *   event: delta     data: { text }
 *   event: done      data: {}
 *   event: error     data: { error }
 */

import { NextRequest } from "next/server";

const LYZR_API_BASE = process.env.LYZR_API_BASE ?? "https://agent-prod.studio.lyzr.ai";
const API_KEY       = process.env.Lyzr_API_KEY ?? "";

function sse(event: string, data: object): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const { agent_id, session_id, message } = body as {
    agent_id:   string;
    session_id?: string;
    message:    string;
  };

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (chunk: string) => controller.enqueue(encoder.encode(chunk));

      if (!API_KEY) {
        send(sse("error", { error: "Lyzr_API_KEY not set in .env.local" }));
        controller.close();
        return;
      }
      if (!agent_id) {
        send(sse("error", { error: "agent_id is required" }));
        controller.close();
        return;
      }

      // Emit activity steps while Lyzr processes
      send(sse("activity", { action: "Connecting to Lyzr agent", icon: "zap",    ts: Date.now() }));
      send(sse("activity", { action: "Processing your request",  icon: "brain",  ts: Date.now() }));

      try {
        const lyzrRes = await fetch(`${LYZR_API_BASE}/v3/inference/stream/`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key":    API_KEY,
            "accept":       "text/event-stream",
          },
          body: JSON.stringify({
            agent_id,
            session_id: session_id ?? `skill-${agent_id}-${Date.now()}`,
            message,
          }),
        });

        if (!lyzrRes.ok) {
          let detail = lyzrRes.statusText;
          try {
            const b = await lyzrRes.json();
            detail = b.detail ?? b.message ?? b.error ?? detail;
          } catch {}
          send(sse("error", { error: `Lyzr ${lyzrRes.status}: ${detail}` }));
          controller.close();
          return;
        }

        send(sse("activity", { action: "Streaming response", icon: "cpu", ts: Date.now() }));

        // Lyzr stream: lines like  "data: <text>"  ending with  "data: [DONE]"
        const reader  = lyzrRes.body!.getReader();
        const decoder = new TextDecoder();
        let   buffer  = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const payload = line.slice(6);
            if (payload === "[DONE]") {
              send(sse("done", {}));
              controller.close();
              return;
            }
            send(sse("delta", { text: payload }));
          }
        }

        // If stream ended without [DONE], close cleanly
        send(sse("done", {}));
      } catch (err) {
        send(sse("error", { error: (err as Error).message }));
      }

      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type":  "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection":    "keep-alive",
    },
  });
}
