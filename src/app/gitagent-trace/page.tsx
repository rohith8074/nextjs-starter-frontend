"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  AlertCircle, RefreshCw, Send, TerminalSquare,
  ChevronDown, ChevronRight, Wrench, MessageSquare,
  Cpu, Clock, DollarSign, CheckCircle2, XCircle,
} from "lucide-react";

// ── Types ──────────────────────────────────────────────────────────────────────

interface TraceEvent {
  type: "system" | "tool_use" | "tool_result" | "assistant" | "delta";
  content: string;
  toolName?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  args?: any;
}

interface AgentTrace {
  _id: string;
  trace_id: string;
  agent_id: string;
  prompt: string;
  output: string;
  events: TraceEvent[];
  tokens: { input: number; output: number; total: number };
  latency_ms: number;
  cost_usd: number;
  status: "success" | "error";
  error?: string;
  created_at: string;
}

interface TracesResponse {
  total: number;
  page: number;
  limit: number;
  traces: AgentTrace[];
}

// ── Live log types ─────────────────────────────────────────────────────────────

interface LiveLog {
  type: string;
  content: string;
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function formatMs(ms: number) {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function formatDate(iso: string) {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short", day: "numeric",
      hour: "2-digit", minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function EventBadge({ type }: { type: string }) {
  const map: Record<string, string> = {
    tool_use:    "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/20",
    tool_result: "bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/20",
    assistant:   "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    delta:       "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    system:      "bg-muted/60 text-muted-foreground border-border",
    error:       "bg-destructive/15 text-destructive border-destructive/20",
  };
  const cls = map[type] ?? map.system;
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider ${cls}`}>
      {type.replace("_", " ")}
    </span>
  );
}

function TraceRow({ trace }: { trace: AgentTrace }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border border-border rounded-xl overflow-hidden">
      {/* Summary row */}
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/30 transition-colors text-left"
      >
        <span className="flex-shrink-0 text-muted-foreground">
          {open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </span>

        {/* Status icon */}
        {trace.status === "success"
          ? <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-500" />
          : <XCircle     className="w-4 h-4 flex-shrink-0 text-destructive" />
        }

        {/* Prompt */}
        <span className="flex-1 min-w-0 text-sm font-semibold text-foreground truncate">
          {trace.prompt}
        </span>

        {/* Meta chips */}
        <span className="hidden md:flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground flex-shrink-0">
          <Clock className="w-3 h-3" />
          {formatMs(trace.latency_ms)}
        </span>
        <span className="hidden md:flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground flex-shrink-0">
          <Cpu className="w-3 h-3" />
          {trace.tokens.total.toLocaleString()} tok
        </span>
        {trace.cost_usd > 0 && (
          <span className="hidden md:flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground flex-shrink-0">
            <DollarSign className="w-3 h-3" />
            {trace.cost_usd.toFixed(4)}
          </span>
        )}
        <span className="text-[11px] font-semibold text-muted-foreground flex-shrink-0 hidden sm:block">
          {formatDate(trace.created_at)}
        </span>
      </button>

      {/* Expanded event detail */}
      {open && (
        <div className="border-t border-border bg-black/5 dark:bg-white/5 px-4 py-4 flex flex-col gap-3">

          {/* Full output */}
          {trace.output && (
            <div className="rounded-lg border border-border bg-card p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                Output
              </p>
              <p className="text-sm font-medium text-foreground whitespace-pre-wrap leading-relaxed">
                {trace.output}
              </p>
            </div>
          )}

          {trace.error && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-destructive mb-1">Error</p>
              <p className="text-sm font-medium text-destructive">{trace.error}</p>
            </div>
          )}

          {/* Event timeline */}
          {trace.events?.length > 0 && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
                Event Timeline ({trace.events.length} events)
              </p>
              <div className="flex flex-col gap-2 max-h-96 overflow-y-auto pr-1">
                {trace.events.map((ev, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    {/* Icon */}
                    <div className="flex-shrink-0 mt-0.5">
                      {ev.type === "tool_use" || ev.type === "tool_result"
                        ? <Wrench    className="w-3.5 h-3.5 text-blue-500" />
                        : <MessageSquare className="w-3.5 h-3.5 text-muted-foreground" />
                      }
                    </div>
                    <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                      <EventBadge type={ev.type} />
                      <p className="text-xs font-mono text-foreground/80 mt-0.5 whitespace-pre-wrap break-all">
                        {ev.content.length > 400 ? ev.content.slice(0, 400) + "…" : ev.content}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Token breakdown */}
          <div className="flex flex-wrap gap-4 text-[11px] font-semibold text-muted-foreground border-t border-border pt-3 mt-1">
            <span>Input tokens: <span className="text-foreground">{trace.tokens.input.toLocaleString()}</span></span>
            <span>Output tokens: <span className="text-foreground">{trace.tokens.output.toLocaleString()}</span></span>
            <span>Total tokens: <span className="text-foreground">{trace.tokens.total.toLocaleString()}</span></span>
            <span>Latency: <span className="text-foreground">{formatMs(trace.latency_ms)}</span></span>
            {trace.cost_usd > 0 && (
              <span>Cost: <span className="text-foreground">${trace.cost_usd.toFixed(5)}</span></span>
            )}
            <span>ID: <span className="font-mono text-foreground/60">{trace.trace_id}</span></span>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function GitAgentTracePage() {
  const [agentId, setAgentId] = useState("");
  const [tracesData, setTracesData] = useState<TracesResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  // Test Agent
  const [prompt, setPrompt] = useState("");
  const [isTesting, setIsTesting] = useState(false);
  const [testLogs, setTestLogs] = useState<LiveLog[]>([]);

  useEffect(() => {
    async function loadConfig() {
      try {
        const res = await fetch("/api/gitagent/config");
        const cfg = await res.json();
        setAgentId(cfg.agentId || "");
      } catch {
        console.error("Failed to fetch gitagent config");
      }
      setReady(true);
    }
    loadConfig();
  }, []);

  const loadTraces = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/gitagent/traces?limit=50");
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      const data: TracesResponse = await res.json();
      setTracesData(data);
    } catch (err) {
      setError((err as Error).message);
      setTracesData(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    loadTraces();
  }, [ready, loadTraces]);

  // Derived metrics from MongoDB traces
  const successCount = tracesData?.traces.filter(t => t.status === "success").length ?? 0;
  const totalCount   = tracesData?.total ?? 0;
  const avgLatency   = tracesData?.traces.length
    ? Math.round(tracesData.traces.reduce((s, t) => s + t.latency_ms, 0) / tracesData.traces.length)
    : 0;
  const totalTokens  = tracesData?.traces.reduce((s, t) => s + t.tokens.total, 0) ?? 0;
  const successRate  = totalCount > 0 ? ((successCount / (tracesData?.traces.length ?? 1)) * 100).toFixed(0) : "—";

  const handleTestAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setIsTesting(true);
    setTestLogs([{ type: "system", content: "Starting GitAgent execution..." }]);

    try {
      const response = await fetch("/api/gitagent/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });

      if (!response.ok) throw new Error(`API Error: ${response.statusText}`);
      if (!response.body) throw new Error("No response body");

      const reader  = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let done = false;

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunk = decoder.decode(value, { stream: true });
          for (const line of chunk.split("\n\n")) {
            if (!line.startsWith("data: ")) continue;
            const dataStr = line.substring(6);
            if (dataStr === "[DONE]") { done = true; break; }
            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.type === "error") {
                setTestLogs(prev => [...prev, { type: "error", content: parsed.error }]);
              } else if (parsed.type === "delta") {
                setTestLogs(prev => {
                  const last = prev[prev.length - 1];
                  if (last?.type === "delta") {
                    const copy = [...prev];
                    copy[copy.length - 1] = { ...last, content: last.content + parsed.content };
                    return copy;
                  }
                  return [...prev, { type: "delta", content: parsed.content }];
                });
              } else if (parsed.type === "tool_use") {
                setTestLogs(prev => [...prev, {
                  type: "tool_use",
                  content: `Tool: ${parsed.toolName}(${JSON.stringify(parsed.args ?? {})})`,
                }]);
              } else if (parsed.type === "tool_result") {
                setTestLogs(prev => [...prev, { type: "tool_result", content: `Result: ${parsed.content}` }]);
              } else if (parsed.type === "system") {
                setTestLogs(prev => [...prev, { type: "system", content: `[${parsed.subtype}] ${parsed.content}` }]);
              }
            } catch { /* ignore partial chunks */ }
          }
        }
      }

      setTestLogs(prev => [...prev, { type: "system", content: "Execution finished. Trace saved to MongoDB." }]);
      setTimeout(loadTraces, 2000);
    } catch (err) {
      setTestLogs(prev => [...prev, { type: "error", content: (err as Error).message }]);
    } finally {
      setIsTesting(false);
      setPrompt("");
    }
  };

  if (!ready) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col pt-6 pb-20 px-4 sm:px-8 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-foreground flex items-center gap-3">
            GitAgent Traces
            <span className="px-2 py-0.5 rounded-md bg-primary/10 border border-primary/20 text-primary text-[10px] uppercase tracking-wider font-bold">
              MongoDB
            </span>
          </h1>
          <p className="text-sm font-semibold text-muted-foreground mt-1">
            Per-run event traces stored from the Prophet ICP agent.
          </p>
        </div>
        <button
          onClick={loadTraces}
          disabled={isLoading}
          className="self-start md:self-auto flex items-center gap-2 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors text-sm font-semibold text-muted-foreground disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Metrics bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Total Runs",    value: totalCount.toLocaleString() },
          { label: "Success Rate",  value: `${successRate}%` },
          { label: "Avg Latency",   value: formatMs(avgLatency) },
          { label: "Total Tokens",  value: totalTokens.toLocaleString() },
        ].map(m => (
          <div key={m.label} className="bg-card border border-border rounded-2xl p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{m.label}</p>
            <p className="text-2xl font-black text-foreground mt-1">{m.value}</p>
          </div>
        ))}
      </div>

      {/* Test Section */}
      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col gap-4">
        <h2 className="text-lg font-black tracking-tight flex items-center gap-2">
          <TerminalSquare className="w-5 h-5 text-primary" />
          Test Agent Live
        </h2>

        {!agentId && (
          <div className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400 font-semibold">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            Set <code className="font-mono">GITAGENT_LYZR_AGENT_ID</code> in .env.local to enable live testing.
          </div>
        )}

        <form onSubmit={handleTestAgent} className="flex gap-2">
          <input
            type="text"
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            disabled={isTesting}
            placeholder="E.g., Which accounts have the highest in-market score right now?"
            className="flex-1 px-4 py-2 rounded-xl border border-border bg-background text-sm font-semibold shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <button
            type="submit"
            disabled={isTesting || !prompt.trim()}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-bold shadow-sm hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center gap-2"
          >
            <Send className="w-4 h-4" />
            {isTesting ? "Running…" : "Run"}
          </button>
        </form>

        {testLogs.length > 0 && (
          <div className="bg-black/5 dark:bg-white/5 border border-border rounded-xl p-4 max-h-72 overflow-y-auto font-mono text-xs flex flex-col gap-1.5">
            {testLogs.map((log, i) => (
              <div
                key={i}
                className={
                  log.type === "error"       ? "text-destructive" :
                  log.type === "tool_use"    ? "text-blue-500" :
                  log.type === "tool_result" ? "text-purple-500" :
                  log.type === "system"      ? "text-muted-foreground" :
                  "text-foreground"
                }
              >
                {log.content}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Trace List */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-lg font-black tracking-tight">Execution Traces</h2>
          <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
            {tracesData?.traces.length ?? 0} / {totalCount} loaded
          </p>
        </div>

        {error && (
          <div className="bg-destructive/10 border border-destructive/20 text-destructive p-4 rounded-xl flex items-start gap-3 text-sm font-semibold">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            {error}
          </div>
        )}

        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          </div>
        )}

        {!isLoading && !error && (tracesData?.traces.length ?? 0) === 0 && (
          <div className="text-center py-12 text-muted-foreground font-semibold text-sm">
            No traces yet. Run a query above and the execution trace will appear here.
          </div>
        )}

        {!isLoading && (tracesData?.traces ?? []).map(trace => (
          <TraceRow key={trace._id} trace={trace} />
        ))}
      </div>
    </div>
  );
}
