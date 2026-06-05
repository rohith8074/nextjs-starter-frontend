"use client";

import { useEffect, useState } from "react";

let cache: Record<string, string> | null = null;

async function fetchConfig(): Promise<Record<string, string>> {
  if (cache) return cache;
  const res = await fetch("/api/skills/config");
  cache = await res.json();
  return cache!;
}

/** Returns the Lyzr agent ID configured for a given skill slug. */
export function useSkillAgent(skillSlug: string): string {
  const [agentId, setAgentId] = useState("");

  useEffect(() => {
    fetchConfig()
      .then(cfg => setAgentId(cfg[skillSlug] ?? ""))
      .catch(() => {});
  }, [skillSlug]);

  return agentId;
}
