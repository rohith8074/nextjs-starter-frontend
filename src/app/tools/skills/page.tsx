"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Zap, ArrowRight, RefreshCw, AlertCircle, Bot } from "lucide-react";

interface Skill {
  skillId:     string;
  name:        string;
  description: string;
  agentId:     string;
  agentName:   string;
  model:       string;
}

function modelBadge(model: string) {
  const m = model.toLowerCase();
  if (m.includes("claude"))  return { label: "Claude",  color: "bg-orange-100 text-orange-700 border-orange-200" };
  if (m.includes("gpt"))     return { label: "GPT",     color: "bg-emerald-100 text-emerald-700 border-emerald-200" };
  if (m.includes("gemini"))  return { label: "Gemini",  color: "bg-blue-100 text-blue-700 border-blue-200" };
  if (m.includes("grok"))    return { label: "Grok",    color: "bg-gray-100 text-gray-700 border-gray-200" };
  if (m.includes("llama"))   return { label: "Llama",   color: "bg-purple-100 text-purple-700 border-purple-200" };
  return { label: model.split("/").pop() ?? "LLM", color: "bg-muted text-muted-foreground border-border" };
}

export default function SkillsLibrary() {
  const router  = useRouter();
  const [skills,  setSkills]  = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res  = await fetch("/api/skills/agents");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load skills");
      setSkills(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  // Group skills by agent
  const byAgent = skills.reduce<Record<string, { agentName: string; model: string; skills: Skill[] }>>(
    (acc, s) => {
      if (!acc[s.agentId]) acc[s.agentId] = { agentName: s.agentName, model: s.model, skills: [] };
      acc[s.agentId].skills.push(s);
      return acc;
    },
    {}
  );

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <Zap className="w-6 h-6 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Skills Library</h1>
            {!loading && (
              <span className="text-[10px] font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                {skills.length} skill{skills.length !== 1 ? "s" : ""}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Skills available from agents configured in <code className="font-mono text-xs">.env.local</code>.
          </p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card text-xs font-semibold text-muted-foreground hover:bg-muted/50 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm mb-6">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-semibold">Could not load skills</p>
            <p className="text-xs mt-0.5 opacity-80">{error}</p>
          </div>
        </div>
      )}

      {/* Loading skeletons */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-36 rounded-2xl bg-muted/20 animate-pulse border border-border" />
          ))}
        </div>
      )}

      {/* Skill cards grouped by agent */}
      {!loading && Object.entries(byAgent).map(([agentId, group]) => {
        const badge = modelBadge(group.model);
        return (
          <div key={agentId} className="mb-8">
            {/* Agent group header */}
            <div className="flex items-center gap-2 mb-3 px-1">
              <Bot className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                {group.agentName}
              </span>
              <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full border ${badge.color}`}>
                {badge.label}
              </span>
              <div className="flex-1 h-px bg-border ml-1" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {group.skills.map(skill => (
                <button
                  key={skill.skillId}
                  onClick={() => router.push(`/tools/skills/agent/${agentId}?skill=${encodeURIComponent(skill.name)}`)}
                  className="text-left group glass-card rounded-2xl p-5 transition-all hover:shadow-lg hover:border-primary/30 border border-border w-full"
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Zap className="w-4 h-4 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-black text-foreground">{skill.name}</p>
                        <p className="text-[10px] font-mono text-muted-foreground/50 mt-0.5">{skill.skillId}</p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 mt-1" />
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {skill.description}
                  </p>
                </button>
              ))}
            </div>
          </div>
        );
      })}

      {/* Empty state */}
      {!loading && !error && skills.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <Zap className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm font-semibold">No skills found</p>
          <p className="text-xs mt-1 max-w-xs mx-auto">
            Add skills to your agents in Lyzr Studio (Tool Configuration → Skills), then they appear here automatically.
          </p>
        </div>
      )}
    </div>
  );
}
