"use client";

import React from "react";
import { DashboardMetrics } from "@/lib/api/traces";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

interface Props {
  metrics: DashboardMetrics | null;
  isLoading: boolean;
}

const fmt = (date: string) =>
  new Date(date + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });

const fmtSec = (ms: number) => `${(ms / 1000).toFixed(1)}s`;
const fmtK   = (n: number)  => n >= 1000 ? `${(n / 1000).toFixed(0)}K` : String(n);

// ── per-chart configs ───────────────────────────────────────────────────────

const creditsConfig: ChartConfig = {
  credits: { label: "Credits", color: "hsl(14 80% 52%)" }, // orange-red
};

const latencyConfig: ChartConfig = {
  avg: { label: "Avg Latency",  color: "hsl(168 76% 42%)" }, // teal
  p95: { label: "P95 Latency",  color: "hsl(220 13% 30%)" }, // dark dashed
};

const errorConfig: ChartConfig = {
  error_rate: { label: "Error Rate", color: "hsl(0 72% 51%)" }, // red
};

const tokenConfig: ChartConfig = {
  input:  { label: "Input Tokens",  color: "hsl(38 92% 50%)"  }, // amber
  output: { label: "Output Tokens", color: "hsl(38 60% 72%)"  }, // lighter amber
};

// ── shared chart wrapper ────────────────────────────────────────────────────
function ChartCard({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col gap-3">
      <div>
        <h3 className="text-sm font-black text-foreground">{title}</h3>
        <p className="text-[11px] font-semibold text-muted-foreground mt-0.5">{subtitle}</p>
      </div>
      <div className="h-[200px]">{children}</div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="w-full h-full flex items-center justify-center text-xs font-bold text-muted-foreground">
      No data for this period
    </div>
  );
}

// ── main export ─────────────────────────────────────────────────────────────
export function TraceAnalyticsCharts({ metrics, isLoading }: Props) {
  if (isLoading || !metrics) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-[280px] rounded-2xl bg-muted/20 animate-pulse border border-border" />
        ))}
      </div>
    );
  }

  const daily = metrics.daily_metrics ?? [];

  const creditsData = daily.map(d => ({
    date: d.date,
    credits: Math.round(d.credits_consumed * 10000) / 10000,
  }));

  const latencyData = daily.map(d => ({
    date: d.date,
    avg: d.avg_latency_ms,
    p95: d.p95_latency_ms ?? undefined,
  }));
  const hasP95 = latencyData.some(d => d.p95 != null);

  const errorData = daily.map(d => ({
    date: d.date,
    error_rate: d.total_traces > 0
      ? Math.round((d.error_count / d.total_traces) * 1000) / 10
      : 0,
  }));

  const tokenData = daily.map(d => ({
    date: d.date,
    input:  d.input_tokens  ?? d.total_tokens,
    output: d.output_tokens ?? 0,
  }));
  const hasSplit = daily.some(d => d.input_tokens != null);

  const xAxisProps = {
    dataKey:  "date" as const,
    tickLine: false,
    axisLine: false,
    tickMargin: 10,
    minTickGap: 40,
    tick: { fontSize: 11, fill: "var(--muted-foreground)", fontWeight: 600 as const },
    tickFormatter: fmt,
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

      {/* 1. Credits Consumed */}
      <ChartCard title="Credits Consumed" subtitle="Daily credit usage trend">
        {creditsData.length ? (
          <ChartContainer config={creditsConfig} className="w-full h-full">
            <LineChart data={creditsData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border)" opacity={0.6} />
              <XAxis {...xAxisProps} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "var(--muted-foreground)", fontWeight: 600 }} width={40} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
              <Line dataKey="credits" type="monotone" stroke="var(--color-credits)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
            </LineChart>
          </ChartContainer>
        ) : <EmptyState />}
      </ChartCard>

      {/* 2. Latency Trends */}
      <ChartCard title="Latency Trends" subtitle="Average and P95 latency over time (seconds)">
        {latencyData.length ? (
          <ChartContainer config={latencyConfig} className="w-full h-full">
            <LineChart data={latencyData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border)" opacity={0.6} />
              <XAxis {...xAxisProps} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "var(--muted-foreground)", fontWeight: 600 }} width={40} tickFormatter={fmtSec} />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent formatter={(v) => fmtSec(Number(v))} />}
              />
              <Line dataKey="avg" type="monotone" stroke="var(--color-avg)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
              {hasP95 && (
                <Line dataKey="p95" type="monotone" stroke="var(--color-p95)" strokeWidth={2} strokeDasharray="5 4" dot={false} activeDot={{ r: 4 }} />
              )}
            </LineChart>
          </ChartContainer>
        ) : <EmptyState />}
      </ChartCard>

      {/* 3. Error Rate */}
      <ChartCard title="Error Rate" subtitle="Error rate percentage over time">
        {errorData.length ? (
          <ChartContainer config={errorConfig} className="w-full h-full">
            <LineChart data={errorData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border)" opacity={0.6} />
              <XAxis {...xAxisProps} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "var(--muted-foreground)", fontWeight: 600 }} width={44} tickFormatter={v => `${v}%`} />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent formatter={(v) => `${Number(v)}%`} />}
              />
              <Line dataKey="error_rate" type="monotone" stroke="var(--color-error_rate)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
            </LineChart>
          </ChartContainer>
        ) : <EmptyState />}
      </ChartCard>

      {/* 4. Token Usage */}
      <ChartCard title="Token Usage" subtitle={hasSplit ? "Input and output tokens over time" : "Total tokens over time"}>
        {tokenData.length ? (
          <ChartContainer config={tokenConfig} className="w-full h-full">
            <LineChart data={tokenData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border)" opacity={0.6} />
              <XAxis {...xAxisProps} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "var(--muted-foreground)", fontWeight: 600 }} width={44} tickFormatter={fmtK} />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent formatter={(v) => Number(v).toLocaleString()} />}
              />
              <Line dataKey="input" type="monotone" stroke="var(--color-input)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
              {hasSplit && (
                <Line dataKey="output" type="monotone" stroke="var(--color-output)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
              )}
            </LineChart>
          </ChartContainer>
        ) : <EmptyState />}
      </ChartCard>

    </div>
  );
}
