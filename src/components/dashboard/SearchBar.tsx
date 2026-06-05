"use client";

import { Send, Mic, Paperclip, ArrowRight, ClipboardList, FileSearch, BarChart3, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEnabledIntegrations } from "@/hooks/use-enabled-integrations";
import type { SuggestedAction } from "@/lib/types";

function ArtistAvatar({ client }: { client: string }) {
  if (client === "Bad Bunny") {
    return (
      <span className="w-5 h-5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20 flex items-center justify-center text-[10px] shrink-0 font-bold">
        🐰
      </span>
    );
  }
  if (client === "Russell Peters") {
    return (
      <span className="w-5 h-5 rounded-full bg-slate-500/10 text-slate-400 border border-slate-500/20 flex items-center justify-center text-[10px] shrink-0 font-bold">
        🎙️
      </span>
    );
  }
  if (client === "Diljit Dosanjh") {
    return (
      <span className="w-5 h-5 rounded-full bg-white text-black border border-white/20 flex items-center justify-center text-[10px] font-black shrink-0">
        D
      </span>
    );
  }
  if (client === "Iron Maiden") {
    return (
      <span className="w-5 h-5 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center text-[10px] shrink-0 font-bold">
        🎸
      </span>
    );
  }
  if (client === "Rosalía") {
    return (
      <span className="w-5 h-5 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/20 flex items-center justify-center text-[10px] shrink-0 font-bold">
        💃
      </span>
    );
  }
  return (
    <span className="w-5 h-5 rounded-full bg-primary/10 text-primary border border-primary/20 flex items-center justify-center text-[9px] shrink-0 font-bold">
      {client.slice(0, 2).toUpperCase()}
    </span>
  );
}

const QUICK_CHIPS = [
  { icon: ClipboardList, label: "Plan a new tour", href: "/tools/skills/survey-designer" },
  { icon: FileSearch, label: "Compare venue options", href: "/console" },
  { icon: BarChart3, label: "Optimize travel & cost", href: "/console" },
  { icon: Sparkles, label: "Review approval queue", href: "/pipeline" },
];

interface SearchBarProps {
  query: string;
  onChange: (val: string) => void;
  onSubmit: () => void;
  suggestedActions: SuggestedAction[];
}

export function SearchBar({ query, onChange, onSubmit, suggestedActions }: SearchBarProps) {
  const { enabledList, hydrated } = useEnabledIntegrations();
  return (
    <div className="mt-6 w-full max-w-2xl">
      {/* Input */}
      <div className="relative">
        <input
          value={query}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onSubmit()}
          placeholder="How can I help with your engagement?"
          className="w-full glass-input rounded-[18px] pl-5 pr-28 py-4 text-sm focus:outline-none placeholder:text-muted-foreground/40"
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
          <label className="p-2 rounded-xl text-muted-foreground/40 hover:text-primary hover:bg-primary/5 transition-colors cursor-pointer" title="Attach file">
            <Paperclip className="w-4 h-4" />
            <input type="file" className="hidden" />
          </label>
          <button className="p-2 rounded-xl text-muted-foreground/40 hover:text-primary hover:bg-primary/5 transition-colors">
            <Mic className="w-4 h-4" />
          </button>
          <button
            onClick={onSubmit}
            disabled={!query.trim()}
            className="p-2.5 rounded-xl bg-gradient-to-br from-primary to-primary-gradient-end text-white hover:opacity-90 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm shadow-primary/10"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Dynamic Integrated Systems strip */}
      {hydrated && enabledList.length > 0 && (
        <div className="mt-3 flex items-center gap-2.5 flex-wrap justify-center">
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/40 mr-1">Integrated Systems</span>
          {enabledList.map((tool) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={tool.id}
              src={tool.logo}
              alt={tool.name}
              title={tool.name}
              className="w-5 h-5 rounded object-contain opacity-60 hover:opacity-100 transition-opacity"
            />
          ))}
        </div>
      )}

      {/* Quick action chips */}
      <div className="flex flex-wrap justify-center gap-2 mt-3">
        {QUICK_CHIPS.map(({ icon: Icon, label, href }) => (
          <Link
            key={label}
            href={href}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium text-muted-foreground bg-primary/[0.06] hover:bg-primary/[0.12] hover:text-primary border border-primary/10 transition-all"
          >
            <Icon className="w-3 h-3" />
            {label}
          </Link>
        ))}
      </div>

      {/* Suggested actions panel (Bypassed card wrapper, uses transparent two-column grid) */}
      <div className="mt-6 w-full text-left">
        <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/50 mb-3 select-none">
          Suggested Actions
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3">
          {suggestedActions.map((action, idx) => (
            <Link key={idx} href={action.href} className="flex items-center gap-2.5 py-1 hover:opacity-85 transition-opacity group">
              <ArtistAvatar client={action.client} />
              <p className="text-xs text-foreground/80 flex-1 min-w-0 truncate">
                {action.label} for <span className="font-semibold text-foreground">{action.client}</span>
              </p>
              <ArrowRight className="w-3.5 h-3.5 text-primary opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
