import { NextRequest, NextResponse } from "next/server";
import { resolveApiKey } from "@/lib/api/lyzr-server";

const LYZR_API_BASE = process.env.LYZR_API_BASE ?? "https://agent-prod.studio.lyzr.ai";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const agentIndex = parseInt(searchParams.get("agent_index") ?? "0") || 0;
  const apiKey = resolveApiKey(agentIndex);
  if (!apiKey) {
    return NextResponse.json({ error: "No Lyzr API key configured. Set Lyzr_API_KEY in .env.local" }, { status: 500 });
  }
  const targetUrl = new URL(`${LYZR_API_BASE}/v3/traces`);

  const startTime = searchParams.get("start_time");
  const endTime   = searchParams.get("end_time");
  const agentId   = searchParams.get("agent_id");
  const page      = searchParams.get("page") || "1";
  const size      = searchParams.get("size") || "10";

  if (startTime) targetUrl.searchParams.append("start_time", startTime);
  if (endTime)   targetUrl.searchParams.append("end_time",   endTime);
  if (agentId)   targetUrl.searchParams.append("agent_id",   agentId);
  targetUrl.searchParams.append("page", page);
  targetUrl.searchParams.append("size", size);

  try {
    const response = await fetch(targetUrl.toString(), {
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
