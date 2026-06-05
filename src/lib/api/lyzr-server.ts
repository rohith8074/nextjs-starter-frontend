/**
 * Server-only helper for resolving Lyzr agent configs.
 * Import ONLY in route.ts (Next.js server routes) — never in client components.
 *
 * API key setup (single, shared):
 *   Lyzr_API_KEY=sk-...
 *
 * Agent IDs — two conventions supported:
 *   Default:  Lyzr_Agent_ID=...
 *   Named:    Lyzr_{Name}_Agent_ID=...   e.g. Lyzr_sales_Agent_ID=...
 *
 * Multi-key (JSON array, each entry has its own key):
 *   Lyzr_Agents=[{"name":"Prod","apiKey":"sk-...","agentId":"..."},...]
 */

export interface AgentEntry {
  name: string;
  agentId: string;
  index: number;
}

/** Display name for an agent ID available as a filter — no API key. */
export interface AgentProfile {
  name: string;
  agentId: string;
}

function capitalize(s: string): string {
  return s.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
}

/**
 * Returns all agent IDs defined in .env.local as filter options.
 * Scans for:
 *   Lyzr_Agent_ID          → { name: "Default", agentId: "..." }
 *   Lyzr_{Name}_Agent_ID   → { name: "{Name}", agentId: "..." }
 *   Lyzr_Agents JSON array → each entry's name + agentId
 */
export function getAgentProfiles(): AgentProfile[] {
  // Multi-key JSON format
  const raw = process.env.Lyzr_Agents;
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
          .filter((a) => a.agentId ?? a.agent_id)
          .map((a) => ({ name: a.name ?? "Agent", agentId: a.agentId ?? a.agent_id }));
      }
    } catch {}
  }

  const profiles: AgentProfile[] = [];

  // Default agent: Lyzr_Agent_ID
  if (process.env.Lyzr_Agent_ID) {
    profiles.push({ name: "Default", agentId: process.env.Lyzr_Agent_ID });
  }

  // Named agents: Lyzr_{Name}_Agent_ID
  for (const [key, value] of Object.entries(process.env)) {
    if (!value) continue;
    const match = key.match(/^lyzr_(.+)_agent_id$/i);
    if (match) {
      profiles.push({ name: capitalize(match[1]), agentId: value });
    }
  }

  return profiles;
}

interface AgentWithKey extends AgentEntry {
  apiKey: string;
}

export function getAllAgents(): AgentWithKey[] {
  const raw = process.env.Lyzr_Agents;
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((a, i) => ({
          name:    a.name    ?? `Agent ${i + 1}`,
          agentId: a.agentId ?? a.agent_id ?? "",
          apiKey:  a.apiKey  ?? a.api_key  ?? "",
          index:   i,
        }));
      }
    } catch {}
  }
  // Backward-compat: single agent from individual env vars
  return [{
    name:    process.env.Lyzr_Agent_Name ?? "Default",
    agentId: process.env.Lyzr_Agent_ID   ?? "",
    apiKey:  process.env.Lyzr_API_KEY    ?? "",
    index:   0,
  }];
}

export function resolveApiKey(agentIndex: number): string | null {
  const agents = getAllAgents();
  const key = agents[agentIndex]?.apiKey;
  return key || null;
}
