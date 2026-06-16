/**
 * POST /api/gitagent/query
 *
 * Runs the Prophet ICP Git Agent using the @open-gitagent/gitagent SDK,
 * exactly matching the pattern from lyzr-sdk.ts in the gitagent examples.
 *
 * SDK pattern (from lyzr-sdk.ts):
 *   import { query } from "@open-gitagent/gitagent"
 *   const result = query({ prompt, dir, model: `lyzr:<agentId>@<baseUrl>` })
 *   for await (const msg of result) { handle msg.type: delta | assistant | tool_use | tool_result | system }
 *   const costs = result.costs()  // totalInputTokens, totalOutputTokens, totalCostUsd
 *
 * Each run is saved to MongoDB `agent_traces` collection so the
 * gitagent-trace page can display full per-message trace detail.
 *
 * Body: { prompt: string, session_id?: string }
 *
 * SSE events emitted to client:
 *   data: { type: "delta",       content: string }
 *   data: { type: "tool_use",    toolName: string, args: object }
 *   data: { type: "tool_result", toolName: string, content: string }
 *   data: { type: "system",      subtype: string, content: string }
 *   data: { type: "assistant",   content: string, usage?: { inputTokens, outputTokens } }
 *   data: { type: "error",       error: string }
 *   data: [DONE]
 */

import { query } from "@open-gitagent/gitagent";
import { NextResponse } from "next/server";
import path from "path";
import clientPromise, { dbName } from "@/lib/mongodb";

// Lyzr base URL (v4 OpenAI-compatible endpoint, from gitagent docs)
// SDK appends /chat/completions automatically
const LYZR_BASE_URL = "https://agent-prod.studio.lyzr.ai/v4";

export async function POST(req: Request) {
  try {
    const { prompt: userPrompt, session_id } = await req.json();

    if (!userPrompt) {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
    }

    const LYZR_API_KEY = process.env.Lyzr_API_KEY;
    if (!LYZR_API_KEY) {
      return NextResponse.json({ error: "Lyzr_API_KEY is missing from .env.local" }, { status: 500 });
    }

    // The SDK checks OPENAI_API_KEY (pi-ai uses the OpenAI client format)
    // Set it to the Lyzr key so it authenticates correctly
    if (!process.env.OPENAI_API_KEY) {
      process.env.OPENAI_API_KEY = LYZR_API_KEY;
    }

    const LYZR_AGENT_ID = process.env.GITAGENT_LYZR_AGENT_ID;
    if (!LYZR_AGENT_ID) {
      return NextResponse.json({ error: "GITAGENT_LYZR_AGENT_ID is missing from .env.local" }, { status: 500 });
    }

    // Agent workspace dir — contains agent.yaml, SOUL.md, RULES.md
    const workspaceDir = path.join(process.cwd(), ".gitagent-workspace");

    // Trace accumulator — saved to MongoDB after streaming completes
    const traceId = session_id || `trace-${Date.now()}`;
    const startTime = Date.now();
    const traceEvents: { type: string; content: string; toolName?: string; args?: unknown }[] = [];
    let fullOutput = "";
    let inputTokens = 0;
    let outputTokens = 0;
    let costUsd = 0;

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        const enqueue = (data: unknown) =>
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));

        try {
          // ── SDK query — identical to lyzr-sdk.ts example ──────────────────
          const result = query({
            prompt: userPrompt,
            dir: workspaceDir,
            // Model format: lyzr:<agent-id>@<base-url>
            model: `lyzr:${LYZR_AGENT_ID}@${LYZR_BASE_URL}`,
            constraints: {
              temperature: 0.3,
              maxTokens: 4096,
            },
            maxTurns: 10,
          });

          for await (const msg of result) {
            switch (msg.type) {
              case "system":
                enqueue({ type: "system", subtype: msg.subtype, content: msg.content });
                traceEvents.push({ type: "system", content: `[${msg.subtype}] ${msg.content}` });
                break;

              case "delta":
                // Real-time text streaming chunk
                enqueue({ type: "delta", content: msg.content });
                fullOutput += msg.content;
                break;

              case "assistant":
                // Final complete message with usage stats
                enqueue({ type: "assistant", content: msg.content, usage: msg.usage });
                traceEvents.push({ type: "assistant", content: msg.content });
                if (msg.usage) {
                  inputTokens  = msg.usage.inputTokens  ?? 0;
                  outputTokens = msg.usage.outputTokens ?? 0;
                }
                break;

              case "tool_use":
                enqueue({ type: "tool_use", toolName: msg.toolName, args: msg.args });
                traceEvents.push({ type: "tool_use", content: `${msg.toolName}(${JSON.stringify(msg.args).slice(0, 200)})`, toolName: msg.toolName, args: msg.args });
                break;

              case "tool_result":
                enqueue({ type: "tool_result", toolName: msg.toolName, content: msg.content });
                traceEvents.push({ type: "tool_result", content: msg.content.slice(0, 500), toolName: msg.toolName });
                break;
            }
          }

          // ── Cost summary (like lyzr-sdk.ts console log) ──────────────────
          const costs = result.costs();
          inputTokens  = costs.totalInputTokens  || inputTokens;
          outputTokens = costs.totalOutputTokens || outputTokens;
          costUsd      = costs.totalCostUsd || 0;

          // ── Save trace to MongoDB agent_traces collection ──────────────────
          try {
            const client = await clientPromise;
            const db     = client.db(dbName);
            await db.collection("agent_traces").insertOne({
              trace_id:    traceId,
              agent_id:    LYZR_AGENT_ID,
              prompt:      userPrompt,
              output:      fullOutput,
              events:      traceEvents,
              tokens:      { input: inputTokens, output: outputTokens, total: inputTokens + outputTokens },
              latency_ms:  Date.now() - startTime,
              cost_usd:    costUsd,
              status:      "success",
              created_at:  new Date(),
            });
          } catch (dbErr) {
            console.error("Failed to save trace to MongoDB:", dbErr);
          }

          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();

        } catch (error) {
          console.error("GitAgent SDK error:", error);
          const errMsg = (error as Error).message;

          // Save error trace to MongoDB
          try {
            const client = await clientPromise;
            const db     = client.db(dbName);
            await db.collection("agent_traces").insertOne({
              trace_id:   traceId,
              agent_id:   LYZR_AGENT_ID,
              prompt:     userPrompt,
              output:     fullOutput,
              events:     traceEvents,
              tokens:     { input: inputTokens, output: outputTokens, total: inputTokens + outputTokens },
              latency_ms: Date.now() - startTime,
              cost_usd:   0,
              status:     "error",
              error:      errMsg,
              created_at: new Date(),
            });
          } catch {}

          enqueue({ type: "error", error: errMsg });
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type":  "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection":    "keep-alive",
      },
    });

  } catch (error) {
    console.error("Error in gitagent route:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
