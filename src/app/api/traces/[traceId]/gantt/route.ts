import { NextRequest, NextResponse } from "next/server";
import { resolveApiKey } from "@/lib/api/lyzr-server";

const LYZR_API_BASE = process.env.LYZR_API_BASE ?? "https://agent-prod.studio.lyzr.ai";

export async function GET(req: NextRequest, { params }: { params: Promise<{ traceId: string }> }) {
  const agentIndex = parseInt(new URL(req.url).searchParams.get("agent_index") ?? "0") || 0;
  const apiKey = resolveApiKey(agentIndex);
  if (!apiKey) {
    return NextResponse.json({ error: "No Lyzr API key configured. Set Lyzr_API_KEY in .env.local" }, { status: 500 });
  }

  const { traceId } = await params;

  try {
    const targetUrl = `${LYZR_API_BASE}/v3/traces/${traceId}/gantt`;
    const response = await fetch(targetUrl, {
      headers: { "x-api-key": apiKey, "accept": "application/json" },
    });

    if (!response.ok) {
      let detail = response.statusText;
      try {
        const body = await response.json();
        detail = body.detail || body.message || body.error || detail;
      } catch {}
      return NextResponse.json({ error: detail }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
