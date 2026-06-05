/**
 * GET /api/skills/agents
 *
 * Returns skills for all agents whose IDs are configured in .env.local.
 * Same filtering rule as the traces page — only .env.local agents.
 *
 * For each agent with a non-empty skills_catalog, we ask the agent
 * to describe its skills in JSON (single inference call per agent).
 * Agents with no skills_catalog are omitted — they are operational
 * agents (like Sales/Product advisors), not skill agents.
 */
import { NextResponse } from "next/server";
import { getAgentProfiles } from "@/lib/api/lyzr-server";

const BASE    = process.env.LYZR_API_BASE ?? "https://agent-prod.studio.lyzr.ai";
const API_KEY = process.env.Lyzr_API_KEY  ?? "";

export interface Skill {
  skillId:     string;
  name:        string;
  description: string;
  agentId:     string;
  agentName:   string;
  model:       string;
}

async function fetchAgentDetail(agentId: string): Promise<{ skillsCatalog: string[]; name: string; model: string } | null> {
  const res = await fetch(`${BASE}/v3/agents/${agentId}`, {
    headers: { "x-api-key": API_KEY, "accept": "application/json" },
  });
  if (!res.ok) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const a: any = await res.json();
  return {
    skillsCatalog: Array.isArray(a.skills_catalog) ? a.skills_catalog : [],
    name:  a.name  ?? agentId,
    model: a.model ?? "",
  };
}

async function fetchSkillsFromAgent(agentId: string): Promise<{ id: string; name: string; description: string }[]> {
  const res = await fetch(`${BASE}/v3/inference/chat/`, {
    method: "POST",
    headers: {
      "x-api-key":    API_KEY,
      "Content-Type": "application/json",
      "accept":       "application/json",
    },
    body: JSON.stringify({
      agent_id:   agentId,
      session_id: `skill-discovery-${agentId}`,
      message:    'List your available skills as a JSON array only. Each item: {"id": "skill_id", "name": "skill name", "description": "one sentence"}. Reply with ONLY the JSON array, no other text.',
    }),
  });
  if (!res.ok) return [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data: any = await res.json();
  const raw = (data.response ?? "").trim();
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {}
  return [];
}

export async function GET() {
  if (!API_KEY) {
    return NextResponse.json({ error: "Lyzr_API_KEY not configured" }, { status: 500 });
  }

  const profiles = getAgentProfiles();
  if (!profiles.length) return NextResponse.json([]);

  // Fetch details for all configured agents in parallel
  const details = await Promise.allSettled(
    profiles.map(p => fetchAgentDetail(p.agentId).then(d => ({ profile: p, detail: d })))
  );

  // Only process agents that have a non-empty skills_catalog
  const skillAgents = details
    .filter(r => r.status === "fulfilled" && r.value.detail && r.value.detail.skillsCatalog.length > 0)
    .map(r => (r as PromiseFulfilledResult<{ profile: typeof profiles[0]; detail: NonNullable<Awaited<ReturnType<typeof fetchAgentDetail>>> }>).value);

  if (!skillAgents.length) return NextResponse.json([]);

  // For each skill agent, ask it to describe its skills (in parallel)
  const skillResults = await Promise.allSettled(
    skillAgents.map(({ profile, detail }) =>
      fetchSkillsFromAgent(profile.agentId).then(skills => ({
        agentId:   profile.agentId,
        agentName: detail.name,
        model:     detail.model,
        skills,
      }))
    )
  );

  const allSkills: Skill[] = skillResults
    .filter(r => r.status === "fulfilled")
    .flatMap(r => {
      const { agentId, agentName, model, skills } =
        (r as PromiseFulfilledResult<{ agentId: string; agentName: string; model: string; skills: { id: string; name: string; description: string }[] }>).value;
      return skills.map(s => ({
        skillId:     s.id   ?? "",
        name:        s.name ?? s.id,
        description: s.description ?? "",
        agentId,
        agentName,
        model,
      }));
    });

  return NextResponse.json(allSkills, {
    headers: { "Cache-Control": "s-maxage=120, stale-while-revalidate=60" },
  });
}
