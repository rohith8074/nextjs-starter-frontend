"use client";

import React, { useState, useEffect, useCallback } from "react";
import { TraceTable } from "@/components/analytics/TraceTable";
import { TraceAnalyticsCharts } from "@/components/analytics/TraceAnalyticsCharts";
import { DashboardMetrics, Trace } from "@/lib/api/traces";
import { AlertCircle, RefreshCw } from "lucide-react";

// ── MongoDB trace shape (from /api/gitagent/traces) ──────────────────────────

interface MongoTrace {
  _id: string;
  trace_id: string;
  agent_id: string;
  prompt: string;
  output: string;
  tokens: { input: number; output: number; total: number };
  latency_ms: number;
  cost_usd: number;
  status: "success" | "error";
  error?: string;
  created_at: string;
}

// ── Map a MongoDB trace to the Trace interface used by TraceTable ─────────────

function toTrace(t: MongoTrace): Trace {
  return {
    id:           t.trace_id,
    agent_id:     "prophet-icp-agent",
    session_id:   t._id,
    status:       t.status,
    start_time:   t.created_at,
    end_time:     t.created_at,
    duration_ms:  t.latency_ms,
    total_tokens: t.tokens.total,
    cost:         t.cost_usd,
  };
}

// ── Derive DashboardMetrics (for charts) from the flat trace list ─────────────

function deriveDashboardMetrics(traces: MongoTrace[]): DashboardMetrics {
  if (!traces.length) {
    return { total_traces: 0, success_rate: 100, avg_latency_ms: 0, total_tokens: 0, active_agents: 0, daily_metrics: [] };
  }

  const byDate: Record<string, MongoTrace[]> = {};
  for (const t of traces) {
    const date = t.created_at ? t.created_at.slice(0, 10) : "unknown";
    if (!byDate[date]) byDate[date] = [];
    byDate[date].push(t);
  }

  const daily_metrics = Object.entries(byDate)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, rows]) => {
      const success_count = rows.filter(r => r.status === "success").length;
      const error_count   = rows.length - success_count;
      const total_tokens  = rows.reduce((s, r) => s + r.tokens.total, 0);
      const input_tokens  = rows.reduce((s, r) => s + r.tokens.input, 0);
      const output_tokens = rows.reduce((s, r) => s + r.tokens.output, 0);
      const avg_latency_ms = rows.reduce((s, r) => s + r.latency_ms, 0) / rows.length;
      const credits_consumed = rows.reduce((s, r) => s + r.cost_usd, 0);
      return {
        date,
        total_traces: rows.length,
        success_count,
        error_count,
        total_tokens,
        input_tokens,
        output_tokens,
        avg_latency_ms,
        credits_consumed,
      };
    });

  const total_traces   = traces.length;
  const success_count  = traces.filter(t => t.status === "success").length;
  const success_rate   = (success_count / total_traces) * 100;
  const avg_latency_ms = traces.reduce((s, t) => s + t.latency_ms, 0) / total_traces;
  const total_tokens   = traces.reduce((s, t) => s + t.tokens.total, 0);

  return { total_traces, success_rate, avg_latency_ms, total_tokens, active_agents: 1, daily_metrics };
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function AgentTracePage() {
  const [metrics, setMetrics]           = useState<DashboardMetrics | null>(null);
  const [traces, setTraces]             = useState<Trace[]>([]);
  const [isLoading, setIsLoading]       = useState(true);
  const [error, setError]               = useState<string | null>(null);

  const loadTraces = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/gitagent/traces?limit=200");
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      const data = await res.json();

      const raw: MongoTrace[] = data.traces ?? [];
      setTraces(raw.map(toTrace));
      setMetrics(deriveDashboardMetrics(raw));
    } catch (err) {
      setError((err as Error).message);
      setTraces([]);
      setMetrics(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { loadTraces(); }, [loadTraces]);

  return (
    <div className="w-full h-full flex flex-col pt-6 pb-20 px-4 sm:px-8 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500 relative">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-foreground flex items-center gap-3">
            Trace Analytics
            <span className="px-2 py-0.5 rounded-md bg-primary/10 border border-primary/20 text-primary text-[10px] uppercase tracking-wider font-bold">
              GitAgent
            </span>
          </h1>
          <p className="text-sm font-semibold text-muted-foreground mt-1">
            Monitor and inspect execution paths for the Prophet ICP GitAgent.
          </p>
        </div>

        <button
          onClick={loadTraces}
          disabled={isLoading}
          className="self-start md:self-auto flex items-center gap-2 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors text-sm font-semibold text-muted-foreground disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          <span>Sync</span>
        </button>
      </div>

      {error ? (
        <div className="bg-destructive/10 border border-destructive/20 text-destructive p-6 rounded-2xl flex items-start gap-4">
          <AlertCircle className="w-6 h-6 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-black text-lg">Connection Failed</h3>
            <p className="font-semibold text-sm mt-1">{error}</p>
            <p className="text-xs mt-2 opacity-80">
              Check that <code className="font-mono">Mongodb_URI</code> is set in <code className="font-mono">.env.local</code> and restart the server.
            </p>
          </div>
        </div>
      ) : (
        <>
          <TraceAnalyticsCharts metrics={metrics} isLoading={isLoading} />

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-lg font-black tracking-tight">Recent Executions</h2>
              <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                {traces.length} runs fetched
              </p>
            </div>
            <TraceTable
              traces={traces}
              isLoading={isLoading}
              onRefreshAll={loadTraces}
            />
          </div>
        </>
      )}
    </div>
  );
}
