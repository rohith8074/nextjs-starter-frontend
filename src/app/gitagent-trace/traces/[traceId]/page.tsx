"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { getTraceGantt, getTraceSummary, GanttChartData, TraceSummary } from "@/lib/api/traces";
import { Bot, Link as LinkIcon, Cpu, Wrench, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend 
} from "recharts";
import Link from "next/link";
import Image from "next/image";
import { Skeleton } from "@/components/ui/skeleton";

function getModelLogo(modelName: string) {
  const normalized = modelName.toLowerCase();
  if (normalized.includes("gpt") || normalized.includes("openai")) return "/logos/openai.svg";
  if (normalized.includes("claude") || normalized.includes("anthropic")) return "/logos/anthropic.svg";
  if (normalized.includes("gemini") || normalized.includes("google")) return "/logos/gemini.svg";
  if (normalized.includes("grok") || normalized.includes("xai")) return "/logos/xai.svg";
  return null;
}

export default function TraceDetailPage() {
  const params = useParams();
  const traceId = params.traceId as string;
  const router = useRouter();

  const [data, setData]       = useState<GanttChartData | null>(null);
  const [summary, setSummary] = useState<TraceSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);

  useEffect(() => {
    async function loadTrace() {
      setIsLoading(true);
      setError(null);
      // Clear stale gantt cache so updated URL + normalization applies
      if (typeof window !== "undefined") {
        Object.keys(localStorage)
          .filter(k => k.startsWith("lyzr_cache_gantt") || k.startsWith("lyzr_cache_summary"))
          .forEach(k => localStorage.removeItem(k));
      }
      const agentIndex = parseInt(
        (typeof window !== "undefined" ? localStorage.getItem("LYZR_AGENT_INDEX") : null) ?? "0"
      ) || 0;
      try {
        const [gantt, sum] = await Promise.allSettled([
          getTraceGantt(traceId, agentIndex),
          getTraceSummary(traceId, agentIndex),
        ]);
        if (gantt.status === "fulfilled") setData(gantt.value);
        else setError((gantt.reason as Error).message || "Failed to load trace");
        if (sum.status === "fulfilled") setSummary(sum.value);
      } finally {
        setIsLoading(false);
      }
    }

    loadTrace();
  }, [traceId]);

  if (isLoading) {
    return (
      <div className="w-full h-full flex flex-col pt-6 pb-20 px-8 gap-6 max-w-7xl mx-auto animate-in fade-in duration-500">
        {/* Header Skeleton */}
        <div className="flex flex-col gap-4 border-b border-border pb-6">
          <Skeleton className="w-36 h-7 rounded-lg" />
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="flex flex-col gap-3">
              <div className="flex gap-2">
                <Skeleton className="w-20 h-5 rounded-full" />
                <Skeleton className="w-32 h-5 rounded-lg" />
              </div>
              <Skeleton className="w-64 h-8 rounded-lg" />
              <Skeleton className="w-48 h-6 rounded-md" />
            </div>
            <div className="flex flex-wrap gap-3">
              {[1, 2, 3, 4, 5].map(i => (
                <Skeleton key={i} className="w-[100px] h-[68px] rounded-xl" />
              ))}
            </div>
          </div>
        </div>

        {/* I/O Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>

        {/* Charts Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Skeleton className="h-[320px] rounded-2xl" />
          <Skeleton className="h-[320px] rounded-2xl" />
        </div>

        {/* Gantt Skeleton */}
        <Skeleton className="h-[400px] rounded-2xl flex-1" />
      </div>
    );
  }

  // Only hard-error if we have NO data at all (both gantt and summary failed)
  if (error && !data && !summary) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center animate-in fade-in duration-500">
        <div className="bg-destructive/10 text-destructive p-6 rounded-2xl border border-destructive/20 text-center max-w-md">
          <h2 className="text-lg font-black mb-2">Error Loading Trace</h2>
          <p className="text-sm font-semibold mb-6">{error}</p>
          <button
            onClick={() => router.back()}
            className="px-4 py-2 bg-background border border-border rounded-xl text-sm font-bold text-foreground hover:bg-muted transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  // Safe derived values — work whether or not gantt data loaded
  const spans = data?.spans ?? [];
  const hasSpans = spans.length > 0;
  const resolvedTraceId = data?.trace_id ?? summary?.trace_id ?? traceId;

  const minTime      = hasSpans ? Math.min(...spans.map(s => new Date(s.start_time).getTime())) : 0;
  const maxTime      = hasSpans ? Math.max(...spans.map(s => new Date(s.end_time).getTime()))   : 0;
  const totalDuration = maxTime - minTime;

  let totalLlmTime = 0, totalToolTime = 0, totalAgentTime = 0;
  const spanTokenData: { name: string; tokens: number }[] = [];

  spans.forEach(span => {
    const dur = new Date(span.end_time).getTime() - new Date(span.start_time).getTime();
    if (span.type === "llm") totalLlmTime += dur;
    else if (span.type === "tool") totalToolTime += dur;
    else totalAgentTime += dur;

    if (span.metadata?.tokens) {
      spanTokenData.push({
        name: (span.name ?? "").substring(0, 15) + ((span.name?.length ?? 0) > 15 ? "..." : ""),
        tokens: span.metadata.tokens,
      });
    }
  });

  // Fall back to summary-level input/output token totals when no span-level data
  const tokenData: { name: string; tokens: number }[] = spanTokenData.length > 0
    ? spanTokenData
    : [
        { name: "Input",  tokens: summary?.input_tokens  ?? 0 },
        { name: "Output", tokens: summary?.output_tokens ?? 0 },
      ].filter(d => d.tokens > 0);

  const durationPieData = [
    { name: "LLM Processing", value: totalLlmTime },
    { name: "Tool Execution", value: totalToolTime },
    { name: "Agent Overhead", value: totalAgentTime }
  ].filter(d => d.value > 0);

  const PIE_COLORS = ["#8b5cf6", "#3b82f6", "#10b981", "#f97316"];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const getIcon = (span: any) => {
    if (span.type === "llm") {
      const modelName = span.metadata?.model || summary?.model;
      if (modelName) {
        const logo = getModelLogo(modelName);
        if (logo) {
          return <Image src={logo} alt="Model" width={14} height={14} className="brightness-0 invert opacity-90" />;
        }
      }
      return <Cpu className="w-3.5 h-3.5" />;
    }
    switch (span.type) {
      case "agent": return <Bot className="w-3.5 h-3.5" />;
      case "tool": return <Wrench className="w-3.5 h-3.5" />;
      case "chain": return <LinkIcon className="w-3.5 h-3.5" />;
      default: return <Cpu className="w-3.5 h-3.5" />;
    }
  };

  const getColor = (type: string, status: string) => {
    if (status === "error") return "bg-destructive text-destructive-foreground";
    switch (type) {
      case "agent": return "bg-primary text-primary-foreground";
      case "llm": return "bg-purple-500 text-white";
      case "tool": return "bg-blue-500 text-white";
      case "chain": return "bg-orange-500 text-white";
      default: return "bg-muted text-foreground";
    }
  };

  return (
    <div className="w-full h-full flex flex-col pt-6 pb-20 px-8 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-border pb-6">
        <Link href="/gitagent-trace" className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors uppercase tracking-wider bg-muted/20 px-3 py-1.5 rounded-lg border border-border/50 w-fit">
          <ArrowLeft className="w-3 h-3" /> Back to GitAgent Analytics
        </Link>

        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            {/* Status + Agent name */}
            <div className="flex items-center gap-3">
              {summary?.status && (
                <span className={cn(
                  "px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border",
                  summary.status.toLowerCase() === "complete" || summary.status.toLowerCase() === "success"
                    ? "bg-success/10 text-success border-success/20"
                    : summary.status.toLowerCase() === "error" || summary.status.toLowerCase() === "failed"
                    ? "bg-destructive/10 text-destructive border-destructive/20"
                    : "bg-primary/10 text-primary border-primary/20"
                )}>
                  {summary.status}
                </span>
              )}
              {summary?.agent_name && (
                <span className="text-xs font-bold text-muted-foreground bg-muted/30 px-2 py-0.5 rounded-lg border border-border">
                  {summary.agent_name}
                </span>
              )}
            </div>

            <h1 className="text-2xl font-black tracking-tight text-foreground">
              Trace Analysis
            </h1>
            <p className="text-xs font-mono text-muted-foreground bg-black/5 dark:bg-white/5 px-2 py-1 rounded-md border border-border w-fit">
              {resolvedTraceId}
            </p>
          </div>

          {/* Summary stats */}
          {summary && (
            <div className="flex flex-wrap gap-3 w-full md:w-auto">
              {[
                { label: "Duration", value: summary.duration_ms >= 1000 ? `${(summary.duration_ms / 1000).toFixed(2)}s` : `${summary.duration_ms}ms` },
                { label: "Input Tokens", value: summary.input_tokens.toLocaleString() },
                { label: "Output Tokens", value: summary.output_tokens.toLocaleString() },
                ...(summary.credits > 0 ? [{ label: "Credits", value: summary.credits.toFixed(4) }] : []),
                ...(summary.model ? [{ label: "Model", value: summary.model, isModel: true }] : [])
              ].map((stat, i) => (
                <div key={i} className="flex flex-col items-center justify-center px-4 py-3 bg-card border border-border rounded-xl shadow-sm flex-1 min-w-[110px]">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1 text-center">{stat.label}</span>
                  {stat.isModel ? (
                    <div className="flex items-center gap-1.5">
                      {getModelLogo(stat.value) && (
                        <Image 
                          src={getModelLogo(stat.value)!} 
                          alt="Model Logo" 
                          width={14} 
                          height={14} 
                          className="opacity-70 dark:brightness-200 dark:contrast-0" 
                        />
                      )}
                      <span className="text-sm sm:text-base font-black text-foreground text-center break-all">{stat.value}</span>
                    </div>
                  ) : (
                    <span className="text-sm sm:text-base font-black text-foreground text-center break-all">{stat.value}</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Input / Output — from gantt or summary */}
      {(data?.input || data?.output || summary?.input || summary?.output) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(data?.input || summary?.input) && (
            <div className="bg-card border border-border rounded-2xl p-5 shadow-sm flex flex-col gap-3">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5 shrink-0">
                <span className="w-2 h-2 rounded-full bg-blue-400 inline-block" />
                Input — User Query
              </p>
              <div className="overflow-y-auto max-h-[400px] pr-2">
                <p className="text-sm font-semibold text-foreground whitespace-pre-wrap leading-relaxed">{data?.input ?? summary?.input}</p>
              </div>
            </div>
          )}
          {(data?.output || summary?.output) && (
            <div className="bg-card border border-border rounded-2xl p-5 shadow-sm flex flex-col gap-3">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5 shrink-0">
                <span className="w-2 h-2 rounded-full bg-success inline-block" />
                Output — Agent Response
              </p>
              <div className="overflow-y-auto max-h-[400px] pr-2">
                <p className="text-sm font-semibold text-foreground whitespace-pre-wrap leading-relaxed">{data?.output ?? summary?.output}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Micro Charts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Duration Breakdown */}
        <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
          <h3 className="text-sm font-black text-foreground mb-4">Time Allocation</h3>
          <div className="h-[250px]">
            {durationPieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={durationPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={4}
                    dataKey="value"
                    stroke="none"
                    animationDuration={1500}
                  >
                    {durationPieData.map((_entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    formatter={(value: number) => [`${value}ms`, 'Duration']}
                    contentStyle={{ borderRadius: "12px", border: "1px solid var(--border)", fontWeight: 700 }}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: "12px", fontWeight: 700 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-sm font-bold text-muted-foreground">No duration data available</div>
            )}
          </div>
        </div>

        {/* Token Usage by Span */}
        <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
          <h3 className="text-sm font-black text-foreground mb-4">Token Consumption</h3>
          <div className="h-[250px]">
            {tokenData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={tokenData} layout="vertical" margin={{ top: 0, right: 30, left: 20, bottom: 0 }}>
                  <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)", fontWeight: 600 }} />
                  <YAxis type="category" dataKey="name" width={100} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)", fontWeight: 600 }} />
                  <RechartsTooltip 
                    contentStyle={{ borderRadius: "12px", border: "1px solid var(--border)", fontWeight: 700 }}
                  />
                  <Bar dataKey="tokens" fill="var(--primary)" radius={[0, 4, 4, 0]} barSize={24} animationDuration={1500} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-sm font-bold text-muted-foreground">No token metadata logged in this trace</div>
            )}
          </div>
        </div>

      </div>

      {/* Gantt Chart Section */}
      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm flex-1">
        <h3 className="text-lg font-black text-foreground mb-6">Execution Critical Path (Gantt)</h3>

        {!hasSpans ? (
          <div className="w-full flex items-center justify-center py-16 text-sm font-bold text-muted-foreground">
            No span data available for this trace.
          </div>
        ) : (
        <div className="overflow-x-auto pb-6">
          <div className="min-w-[700px] relative">

            {/* Timeline Header (Axis) */}
            <div className="flex border-b border-border/50 pb-2 mb-4 relative h-6">
              <div className="absolute left-[240px] right-0 flex justify-between text-xs font-bold text-muted-foreground">
                <span>0ms</span>
                <span>{(totalDuration / 2).toFixed(0)}ms</span>
                <span>{totalDuration}ms</span>
              </div>
            </div>

            {/* Spans */}
            <div className="flex flex-col gap-4 relative">
              {/* Background grid lines */}
              <div className="absolute top-0 bottom-0 left-[240px] right-0 flex justify-between pointer-events-none">
                <div className="w-px h-full bg-border/20" />
                <div className="w-px h-full bg-border/20" />
                <div className="w-px h-full bg-border/20" />
              </div>

              {spans.map((span) => {
                const startOffset = new Date(span.start_time).getTime() - minTime;
                const duration = new Date(span.end_time).getTime() - new Date(span.start_time).getTime();
                
                const leftPercent = (startOffset / totalDuration) * 100;
                const widthPercent = Math.max((duration / totalDuration) * 100, 0.5);
                
                const depth = span.parent_id ? 1 : 0;

                return (
                  <div key={span.id} className="flex items-center group relative z-10">
                    {/* Left Label */}
                    <div 
                      className="w-[240px] flex-shrink-0 pr-4 flex items-center gap-3"
                      style={{ paddingLeft: `${depth * 20}px` }}
                    >
                      <div className={cn("p-2 rounded-lg", getColor(span.type, span.status))}>
                        {getIcon(span)}
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm font-bold truncate text-foreground">{span.name}</span>
                        <span className="text-[10px] font-mono text-muted-foreground uppercase">{span.type}</span>
                      </div>
                    </div>

                    {/* Gantt Bar */}
                    <div className="flex-1 relative h-10 bg-muted/10 group-hover:bg-muted/30 transition-colors rounded-xl flex items-center">
                      <div 
                        className={cn(
                          "absolute top-2 bottom-2 rounded-full shadow-sm flex items-center px-3 min-w-[24px] transition-all",
                          getColor(span.type, span.status)
                        )}
                        style={{
                          left: `${leftPercent}%`,
                          width: `${widthPercent}%`
                        }}
                      >
                        {widthPercent > 10 && (
                          <span className="text-[10px] font-bold opacity-90 truncate mx-auto">
                            {duration}ms
                          </span>
                        )}
                      </div>
                      
                      {/* Tooltip */}
                      <div className="absolute hidden group-hover:flex flex-col bg-popover text-popover-foreground border border-border shadow-xl p-4 rounded-xl z-50 w-56 text-sm -top-2 left-1/2 -translate-x-1/2 -translate-y-full">
                        <span className="font-bold mb-2 text-base">{span.name}</span>
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>Duration:</span>
                          <span className="font-mono font-bold text-foreground">{duration}ms</span>
                        </div>
                        {span.metadata?.tokens && (
                          <div className="flex justify-between text-xs text-muted-foreground mt-1">
                            <span>Tokens:</span>
                            <span className="font-mono font-bold text-foreground">{span.metadata.tokens}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
