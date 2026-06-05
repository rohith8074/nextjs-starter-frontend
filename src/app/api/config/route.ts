import { NextResponse } from "next/server";
import { getAllAgents, getAgentProfiles } from "@/lib/api/lyzr-server";

export async function GET() {
  const all = getAllAgents();
  const profiles = getAgentProfiles();
  return NextResponse.json({
    // API-key-indexed entries (proxy key selection) — never includes apiKey
    agents: all.map(({ name, agentId, index }) => ({ name, agentId, index })),
    // All agent IDs scanned from Lyzr_Agent_ID + Lyzr_{Name}_Agent_ID env vars
    agentProfiles: profiles,
    hasApiKey: all.some(a => Boolean(a.apiKey)),
    defaultAgentId: all[0]?.agentId ?? "",
  });
}
