"use client";

import React, { useState } from "react";
import { Trace, getTraceSummary } from "@/lib/api/traces";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Cpu } from "lucide-react";
import Image from "next/image";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

// ── Model logo resolution ────────────────────────────────────────────────────

interface ModelMeta {
  logo: string;
  color: string; // tint shown when logo is used as a colored icon
}

function resolveModel(modelName: string): ModelMeta | null {
  const n = modelName.toLowerCase();
  if (n.includes("gpt") || n.includes("openai") || n.includes("o1") || n.includes("o3") || n.includes("o4"))
    return { logo: "/logos/chatgpt-logo.jpg", color: "#10a37f" };
  if (n.includes("claude") || n.includes("anthropic"))
    return { logo: "/logos/anthropic.svg", color: "#d97706" };
  if (n.includes("gemini") || n.includes("google") || n.includes("bard"))
    return { logo: "/logos/gemini.svg",    color: "#8e75b2" };
  if (n.includes("grok") || n.includes("xai") || n.includes("x.ai"))
    return { logo: "/logos/xai.svg",       color: "#000000" };
  if (n.includes("llama") || n.includes("meta"))
    return { logo: "/logos/meta.svg",      color: "#0082fb" };
  if (n.includes("mistral") || n.includes("mixtral"))
    return { logo: "/logos/mistral.svg",   color: "#f54e42" };
  if (n.includes("ollama"))
    return { logo: "/logos/ollama.svg",    color: "#000000" };
  return null;
}

// Async per-row logo: fetches summary once, with 6 s timeout & graceful fallback
function AsyncModelLogo({ traceId }: { traceId: string }) {
  const [meta, setMeta]   = React.useState<ModelMeta | null | "loading" | "failed">("loading");

  React.useEffect(() => {
    let cancelled = false;
    const agentIndex = parseInt(
      (typeof window !== "undefined" ? localStorage.getItem("LYZR_AGENT_INDEX") : null) ?? "0"
    ) || 0;

    const timeout = setTimeout(() => {
      if (!cancelled) setMeta("failed");
    }, 6000);

    getTraceSummary(traceId, agentIndex)
      .then(res => {
        clearTimeout(timeout);
        if (!cancelled) {
          const resolved = res.model ? resolveModel(res.model) : null;
          setMeta(resolved ?? "failed");
        }
      })
      .catch(() => {
        clearTimeout(timeout);
        if (!cancelled) setMeta("failed");
      });

    return () => { cancelled = true; clearTimeout(timeout); };
  }, [traceId]);

  if (meta === "loading") {
    return <div className="w-5 h-5 rounded-md bg-muted/40 animate-pulse" />;
  }
  if (meta === "failed" || !meta) {
    return <Cpu className="w-4 h-4 text-muted-foreground/40" />;
  }

  const isRaster = meta.logo.endsWith(".jpg") || meta.logo.endsWith(".png");
  return (
    <Image
      src={meta.logo}
      alt="model"
      width={18}
      height={18}
      className={isRaster ? "rounded-sm object-contain" : "opacity-75 dark:invert"}
    />
  );
}

// ── Timestamp formatter — matches Lyzr Studio "3 Jun 2026, 07:05:22 pm" ────
// Lyzr API timestamps have no "Z" suffix → browsers parse as local time.
// Append "Z" to force UTC parsing, then display in the user's local timezone.
function fmtTimestamp(ts: string): string {
  if (!ts) return "—";
  const utc = ts.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(ts) ? ts : ts + "Z";
  const d   = new Date(utc);
  if (isNaN(d.getTime())) return ts;
  const day   = d.getDate();
  const month = d.toLocaleDateString("en-US", { month: "short" });
  const year  = d.getFullYear();
  const time  = d.toLocaleTimeString("en-US", {
    hour:   "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).toLowerCase();
  return `${day} ${month} ${year}, ${time}`;
}

// ── Component ────────────────────────────────────────────────────────────────

interface TraceTableProps {
  traces: Trace[];
  isLoading: boolean;
  onRefreshAll?: () => void;
}

export function TraceTable({ traces, isLoading, onRefreshAll }: TraceTableProps) {
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(traces.length / pageSize));

  React.useEffect(() => { setCurrentPage(1); }, [traces.length]);

  const paginatedTraces = traces.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  if (isLoading) {
    return (
      <div className="w-full bg-card border border-border rounded-2xl p-8 flex flex-col items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary/50 mb-4" />
        <p className="text-sm font-semibold text-muted-foreground">Loading trace history...</p>
      </div>
    );
  }

  if (!traces || traces.length === 0) {
    return (
      <div className="w-full bg-card border border-border rounded-2xl p-8 flex flex-col items-center justify-center min-h-[400px]">
        <p className="text-sm font-semibold text-muted-foreground">No traces found for this period.</p>
        {onRefreshAll && (
          <button
            onClick={onRefreshAll}
            className="mt-3 px-4 py-1.5 rounded-xl border border-border bg-card text-xs font-bold text-muted-foreground hover:bg-muted/50 transition-colors"
          >
            Load all agent traces
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="w-full bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border bg-black/[0.02] dark:bg-white/[0.02]">
              <th className="py-4 px-5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground w-14">Model</th>
              <th className="py-4 px-5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Trace ID</th>
              <th className="py-4 px-5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Agent Name</th>
              <th className="py-4 px-5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Start Time</th>
              <th className="py-4 px-5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground text-right">Duration</th>
              <th className="py-4 px-5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground text-right">Cost</th>
              <th className="py-4 px-5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground text-right">Tokens</th>
              <th className="py-4 px-5 w-10"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paginatedTraces.map((trace) => (
              <tr
                key={trace.id}
                onClick={() => trace.id && router.push(`/agent-trace/traces/${trace.id}`)}
                className="group hover:bg-muted/10 cursor-pointer transition-colors"
              >
                <td className="py-3 px-5">
                  <div className="flex items-center justify-center w-7 h-7">
                    <AsyncModelLogo traceId={trace.id ?? ""} />
                  </div>
                </td>
                <td className="py-3 px-5">
                  <span className="text-sm font-bold font-mono group-hover:text-primary transition-colors">
                    {(trace.id ?? "").substring(0, 12)}…
                  </span>
                </td>
                <td className="py-3 px-5">
                  <span className="text-xs font-semibold px-2 py-1 bg-black/[0.04] dark:bg-white/10 rounded-md">
                    {trace.agent_id ?? "—"}
                  </span>
                </td>
                <td className="py-3 px-5">
                  <span className="text-xs text-muted-foreground font-semibold">
                    {fmtTimestamp(trace.start_time)}
                  </span>
                </td>
                <td className="py-3 px-5 text-right">
                  <span className="text-sm font-semibold">{((trace.duration_ms ?? 0) / 1000).toFixed(2)}s</span>
                </td>
                <td className="py-3 px-5 text-right">
                  <span className="text-sm font-semibold">
                    {trace.cost != null ? trace.cost.toFixed(4) : "—"}
                  </span>
                </td>
                <td className="py-3 px-5 text-right">
                  <span className="text-sm font-semibold">{(trace.total_tokens ?? 0).toLocaleString()}</span>
                </td>
                <td className="py-3 px-5 text-right">
                  <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination + Refresh All */}
      <div className="p-4 border-t border-border bg-black/[0.01] dark:bg-white/[0.01] flex items-center justify-between gap-4">
        {onRefreshAll ? (
          <button
            onClick={onRefreshAll}
            className="px-3 py-1.5 rounded-xl border border-border bg-card text-xs font-bold text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors"
          >
            ↺ Load all agent traces
          </button>
        ) : <div />}

        {totalPages > 1 && (
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  className={currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                />
              </PaginationItem>
              <PaginationItem>
                <span className="text-xs font-semibold text-muted-foreground px-4">
                  Page {currentPage} of {totalPages}
                </span>
              </PaginationItem>
              <PaginationItem>
                <PaginationNext
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  className={currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
      </div>
    </div>
  );
}
