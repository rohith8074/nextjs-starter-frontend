"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { TraceTable } from "@/components/analytics/TraceTable";
import { TraceAnalyticsCharts } from "@/components/analytics/TraceAnalyticsCharts";
import {
  getTraceDashboard, getTraces,
  DashboardMetrics, Trace, TracePaginatedResponse,
  AgentEntry, AgentProfile,
} from "@/lib/api/traces";
import { AlertCircle, RefreshCw, ChevronDown, Bot } from "lucide-react";

export default function AnalyticsDashboard() {
  const [startDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split("T")[0];
  });
  const [endDate] = useState(() => new Date().toISOString().split("T")[0]);

  const [agentId, setAgentId]         = useState("");
  const [agentProfiles, setAgentProfiles] = useState<AgentProfile[]>([]);
  const agentProfilesRef              = useRef<AgentProfile[]>([]);
  const [agents, setAgents]           = useState<AgentEntry[]>([]);
  const [selectedAgentIndex, setSelectedAgentIndex] = useState(0);

  const [metrics, setMetrics]         = useState<DashboardMetrics | null>(null);
  const [isMetricsLoading, setIsMetricsLoading] = useState(true);
  const [traces, setTraces]           = useState<Trace[]>([]);
  const [isTracesLoading, setIsTracesLoading] = useState(true);
  const [error, setError]             = useState<string | null>(null);
  const [ready, setReady]             = useState(false);

  useEffect(() => {
    async function loadConfig() {
      Object.keys(localStorage)
        .filter(k => k.startsWith("lyzr_cache_"))
        .forEach(k => localStorage.removeItem(k));

      try {
        const res = await fetch("/api/config");
        const cfg = await res.json();

        const profiles: AgentProfile[] = cfg.agentProfiles ?? [];
        agentProfilesRef.current = profiles;
        setAgentProfiles(profiles);

        const agentList: AgentEntry[] = cfg.agents ?? [{ name: "Default", agentId: cfg.defaultAgentId ?? "", index: 0 }];
        setAgents(agentList);

        const storedIdx = parseInt(localStorage.getItem("LYZR_AGENT_INDEX") || "0") || 0;
        setSelectedAgentIndex(storedIdx < agentList.length ? storedIdx : 0);

        const stored   = localStorage.getItem("LYZR_AGENT_ID");
        // Default: show all (empty = no filter)
        const defaultId = stored ?? "";
        setAgentId(defaultId);
      } catch {
        const stored = localStorage.getItem("LYZR_AGENT_ID");
        if (stored) setAgentId(stored);
      }
      setReady(true);
    }
    loadConfig();
  }, []);

  const loadDashboard = useCallback(async () => {
    setIsMetricsLoading(true);
    setIsTracesLoading(true);
    setError(null);

    const profiles = agentProfilesRef.current;
    const showAll  = !agentId && profiles.length > 1;

    const baseFilters = {
      start_time: startDate ? new Date(startDate).toISOString() : undefined,
      end_time:   endDate   ? new Date(endDate).toISOString()   : undefined,
    };

    try {
      if (showAll && profiles.length > 0) {
        // "All agents" mode: fetch per configured agent hex ID so both KPI and table
        // show only the agents defined in .env.local (not the whole account).
        const perAgent = await Promise.allSettled([
          ...profiles.map(p => getTraceDashboard({ ...baseFilters, agent_id: p.agentId }, selectedAgentIndex)),
        ]);
        const perTraces = await Promise.allSettled([
          ...profiles.map(p => getTraces({ ...baseFilters, agent_id: p.agentId }, 1, 50, selectedAgentIndex)),
        ]);

        // Aggregate dashboard metrics from all configured agents
        const metricsList = perAgent
          .filter(r => r.status === "fulfilled")
          .map(r => (r as PromiseFulfilledResult<DashboardMetrics>).value);

        if (metricsList.length) {
          const total_traces   = metricsList.reduce((s, m) => s + m.total_traces, 0);
          const total_tokens   = metricsList.reduce((s, m) => s + m.total_tokens, 0);
          const avg_latency_ms = metricsList.reduce((s, m) => s + m.avg_latency_ms, 0) / metricsList.length;
          const success_rate   = total_traces > 0
            ? metricsList.reduce((s, m) => s + m.success_rate * m.total_traces, 0) / total_traces
            : 100;
          const daily_metrics  = metricsList.flatMap(m => m.daily_metrics ?? []);
          setMetrics({ total_traces, total_tokens, avg_latency_ms, success_rate, active_agents: metricsList.length, daily_metrics });
        }

        // Combine traces from all configured agents, sorted newest first
        const combined: Trace[] = perTraces
          .filter(r => r.status === "fulfilled")
          .flatMap(r => (r as PromiseFulfilledResult<TracePaginatedResponse>).value.data ?? []);
        combined.sort((a, b) => new Date(b.start_time || 0).getTime() - new Date(a.start_time || 0).getTime());
        setTraces(combined.slice(0, 100));
      } else {
        // Single agent selected (or no profiles configured)
        const filters = { ...baseFilters, agent_id: agentId || undefined };
        const [metricsRes, tracesRes] = await Promise.all([
          getTraceDashboard(filters, selectedAgentIndex),
          getTraces(filters, 1, 100, selectedAgentIndex),
        ]);
        setMetrics(metricsRes);
        setTraces(tracesRes.data ?? []);
      }
    } catch (err) {
      setError((err as Error).message || "Failed to fetch trace data.");
      setMetrics(null);
      setTraces([]);
    } finally {
      setIsMetricsLoading(false);
      setIsTracesLoading(false);
    }
  }, [startDate, endDate, agentId, selectedAgentIndex]);

  const handleSync = useCallback(async () => {
    if (typeof window !== "undefined") {
      Object.keys(localStorage)
        .filter(k => k.startsWith("lyzr_cache_"))
        .forEach(k => localStorage.removeItem(k));
    }
    await loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!ready) return;
    loadDashboard();
  }, [ready, loadDashboard]);

  useEffect(() => {
    localStorage.setItem("LYZR_AGENT_ID", agentId);
  }, [agentId]);

  useEffect(() => {
    localStorage.setItem("LYZR_AGENT_INDEX", selectedAgentIndex.toString());
  }, [selectedAgentIndex]);

  if (!ready) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  const multiKey        = agents.length > 1;

  return (
    <div className="w-full h-full flex flex-col pt-6 pb-20 px-4 sm:px-8 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500 relative">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-foreground flex items-center gap-3">
            Trace Analytics
            <span className="px-2 py-0.5 rounded-md bg-success/10 border border-success/20 text-success text-[10px] uppercase tracking-wider font-bold">
              Live API
            </span>
          </h1>
          <p className="text-sm font-semibold text-muted-foreground mt-1">
            Monitor and inspect execution paths for your agents.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleSync}
            disabled={isMetricsLoading || isTracesLoading}
            title="Sync Data from Lyzr"
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors text-sm font-semibold text-muted-foreground disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${(isMetricsLoading || isTracesLoading) ? "animate-spin" : ""}`} />
            <span>Sync</span>
          </button>

          {/* API-key selector — multi-key setup only */}
          {multiKey && (
            <div className="relative">
              <select
                value={selectedAgentIndex}
                onChange={e => setSelectedAgentIndex(parseInt(e.target.value))}
                className="appearance-none pl-3 pr-8 py-1.5 rounded-xl border border-border bg-card text-sm font-semibold shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
              >
                {agents.map(a => (
                  <option key={a.index} value={a.index}>{a.name}</option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-muted-foreground" />
            </div>
          )}

          {/* Agent ID filter dropdown */}
          {agentProfiles.length > 0 ? (
            <div className="relative">
              <select
                value={agentId}
                onChange={e => setAgentId(e.target.value)}
                className="appearance-none pl-9 pr-8 py-1.5 rounded-xl border border-border bg-card text-sm font-semibold shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer min-w-[160px]"
              >
                <option value="">All Agents</option>
                {agentProfiles.map(p => (
                  <option key={p.agentId} value={p.agentId}>{p.name}</option>
                ))}
              </select>
              <Bot className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-muted-foreground" />
              <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-muted-foreground" />
            </div>
          ) : (
            <input
              type="text"
              placeholder="Filter by Agent Name..."
              value={agentId}
              onChange={e => setAgentId(e.target.value)}
              className="px-3 py-1.5 w-48 rounded-xl border border-border bg-card text-sm font-semibold shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/20 font-mono"
            />
          )}

        </div>
      </div>      {error ? (
        <div className="bg-destructive/10 border border-destructive/20 text-destructive p-6 rounded-2xl flex items-start gap-4">
          <AlertCircle className="w-6 h-6 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-black text-lg">Connection Failed</h3>
            <p className="font-semibold text-sm mt-1">{error}</p>
            <p className="text-xs mt-2 opacity-80">
              Check that <code className="font-mono">Lyzr_API_KEY</code> is set in <code className="font-mono">.env.local</code> and restart the server.
            </p>
          </div>
        </div>
      ) : (
        <>
          <TraceAnalyticsCharts metrics={metrics} isLoading={isMetricsLoading} />


          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-lg font-black tracking-tight">Recent Executions</h2>
              <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                {traces?.length ?? 0} runs fetched
              </p>
            </div>
            <TraceTable
              traces={traces}
              isLoading={isTracesLoading}
              onRefreshAll={() => setAgentId("")}
            />
          </div>
        </>
      )}
    </div>
  );
}
