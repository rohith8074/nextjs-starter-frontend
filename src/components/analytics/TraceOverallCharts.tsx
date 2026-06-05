"use client";

import React from "react";
import { DashboardMetrics } from "@/lib/api/traces";
import {
  CartesianGrid, Line, LineChart, XAxis,
  PieChart, Pie, Cell, Legend, Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";

const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

interface TraceOverallChartsProps {
  metrics: DashboardMetrics | null;
  isLoading: boolean;
  /** Per-agent breakdown — present when "All Agents" is selected */
  agentMetrics?: { name: string; metrics: DashboardMetrics }[];
}

export function TraceOverallCharts({ metrics, isLoading, agentMetrics = [] }: TraceOverallChartsProps) {
  if (isLoading || !metrics) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 h-[320px] rounded-2xl bg-muted/20 animate-pulse border border-border" />
        <div className="h-[320px] rounded-2xl bg-muted/20 animate-pulse border border-border" />
      </div>
    );
  }

  // ── Multi-agent: build one column per agent per date ─────────────────────
  const showMulti = agentMetrics.length > 1;

  const allDates = showMulti
    ? [...new Set(agentMetrics.flatMap(am => am.metrics.daily_metrics.map(d => d.date)))].sort()
    : [];

  const multiLineData = allDates.map(date => {
    const row: Record<string, unknown> = {
      date: new Date(date + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    };
    agentMetrics.forEach(am => {
      const day = am.metrics.daily_metrics.find(d => d.date === date);
      row[am.name] = day?.total_traces ?? 0;
    });
    return row;
  });

  const multiConfig: ChartConfig = {};
  agentMetrics.forEach((am, i) => {
    multiConfig[am.name] = {
      label: am.name,
      color: CHART_COLORS[i % CHART_COLORS.length],
    };
  });

  // ── Single-agent: simple line with colored dots ───────────────────────────
  const singleConfig: ChartConfig = {
    executions: { label: "Executions", color: "var(--primary)" },
  };

  const singleLineData = (metrics.daily_metrics ?? []).map(d => ({
    date: new Date(d.date + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    executions: d.total_traces,
    dotColor: d.error_count > 0 ? "#ef4444" : "#10b981",
  }));

  // ── Pie chart ─────────────────────────────────────────────────────────────
  const totalSuccess = metrics.daily_metrics?.reduce((s, d) => s + d.success_count, 0) ?? 0;
  const totalError   = metrics.daily_metrics?.reduce((s, d) => s + d.error_count,   0) ?? 0;
  const successCount = totalSuccess || Math.round(metrics.total_traces * metrics.success_rate / 100);
  const errorCount   = Math.max(0, totalError || (metrics.total_traces - successCount));

  const pieData = [
    { name: "Success", value: successCount, color: "#10b981" },
    { name: "Error",   value: errorCount,   color: "#ef4444" },
  ].filter(d => d.value > 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">

      {/* Line Chart — multi or single */}
      <div className="lg:col-span-2 bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col">
        <h3 className="text-sm font-black text-foreground mb-1">Execution Volume</h3>
        <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-4">
          {showMulti ? "All Agents — Last 7 Days" : "Last 7 Days"}
        </p>

        <div className="flex-1 min-h-[220px]">
          {showMulti ? (
            <ChartContainer config={multiConfig} className="w-full h-full">
              <LineChart
                data={multiLineData}
                margin={{ top: 8, left: 8, right: 8, bottom: 0 }}
              >
                <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.5} />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)", fontWeight: 600 }}
                />
                <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                {agentMetrics.map((am, i) => (
                  <Line
                    key={am.name}
                    dataKey={am.name}
                    type="monotone"
                    stroke={CHART_COLORS[i % CHART_COLORS.length]}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />
                ))}
              </LineChart>
            </ChartContainer>
          ) : (
            <ChartContainer config={singleConfig} className="w-full h-full">
              <LineChart
                data={singleLineData}
                margin={{ top: 16, left: 8, right: 8, bottom: 0 }}
              >
                <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.5} />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)", fontWeight: 600 }}
                />
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent indicator="line" nameKey="executions" hideLabel={false} />}
                />
                <Line
                  dataKey="executions"
                  type="monotone"
                  stroke="var(--primary)"
                  strokeWidth={2}
                  dot={({ payload, ...props }) => (
                    <circle
                      key={payload.date}
                      r={5}
                      cx={props.cx}
                      cy={props.cy}
                      fill={payload.dotColor ?? "var(--primary)"}
                      stroke={payload.dotColor ?? "var(--primary)"}
                    />
                  )}
                  activeDot={{ r: 7 }}
                />
              </LineChart>
            </ChartContainer>
          )}
        </div>
      </div>

      {/* Donut Chart — Status Breakdown */}
      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col items-center justify-center relative">
        <h3 className="text-sm font-black text-foreground mb-1 w-full text-left">Status Breakdown</h3>
        <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-2 w-full text-left">Overall Ratio</p>

        <div className="flex-1 w-full min-h-[200px] relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={85}
                paddingAngle={pieData.length > 1 ? 5 : 0}
                dataKey="value"
                stroke="none"
                animationDuration={1500}
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ borderRadius: "12px", border: "1px solid var(--border)", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}
                itemStyle={{ fontWeight: 700 }}
              />
              <Legend
                verticalAlign="bottom"
                height={36}
                iconType="circle"
                wrapperStyle={{ fontSize: "12px", fontWeight: 700 }}
              />
            </PieChart>
          </ResponsiveContainer>

          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-2xl font-black">{metrics.success_rate.toFixed(1)}%</span>
            <span className="text-[10px] font-bold text-muted-foreground uppercase">Success</span>
          </div>
        </div>
      </div>

    </div>
  );
}
