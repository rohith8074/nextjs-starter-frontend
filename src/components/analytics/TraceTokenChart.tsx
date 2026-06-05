"use client"

import * as React from "react"
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig,
} from "@/components/ui/chart"
import { Trace, AgentProfile } from "@/lib/api/traces"

interface TraceTokenChartProps {
  traces: Trace[];
  /** Only agents from .env.local — drives the tabs, not raw trace data */
  agentProfiles: AgentProfile[];
}

/** Match a trace's agent_id (which is the agent name, e.g. "Product_Star_health")
 *  to one of the configured profiles by checking if the name substring matches. */
function resolveProfileName(traceAgentId: string, profiles: AgentProfile[]): string {
  const lower = traceAgentId.toLowerCase();
  const match = profiles.find(p => lower.includes(p.name.toLowerCase()));
  return match ? match.name : "Other";
}

export function TraceTokenChart({ traces, agentProfiles }: TraceTokenChartProps) {
  const [selected, setSelected] = React.useState<string>("all")

  const { chartData, totalByProfile, totalTokens } = React.useMemo(() => {
    // Build date-keyed map: { date, all: N, Product: N, Sales: N }
    const dataMap: Record<string, Record<string, number>> = {};
    const profTotals: Record<string, number> = { all: 0 };
    agentProfiles.forEach(p => { profTotals[p.name] = 0; });

    traces.forEach(t => {
      const date = new Date(t.start_time).toISOString().split("T")[0];
      const tokens = t.total_tokens || 0;
      const profName = resolveProfileName(t.agent_id || "", agentProfiles);

      if (!dataMap[date]) {
        dataMap[date] = { all: 0 };
        agentProfiles.forEach(p => { dataMap[date][p.name] = 0; });
      }

      dataMap[date].all += tokens;
      profTotals.all    += tokens;

      if (profName !== "Other") {
        dataMap[date][profName] = (dataMap[date][profName] ?? 0) + tokens;
        profTotals[profName]    = (profTotals[profName]    ?? 0) + tokens;
      }
    });

    return {
      chartData:      Object.entries(dataMap).sort(([a], [b]) => a.localeCompare(b)).map(([date, vals]) => ({ date, ...vals })),
      totalByProfile: profTotals,
      totalTokens:    profTotals.all,
    };
  }, [traces, agentProfiles]);

  // Build ChartConfig with one entry per configured profile
  const chartConfig = React.useMemo<ChartConfig>(() => {
    const cfg: ChartConfig = { all: { label: "All Agents", color: "var(--primary)" } };
    agentProfiles.forEach((p, i) => {
      cfg[p.name] = { label: p.name, color: `var(--chart-${(i % 5) + 1})` };
    });
    return cfg;
  }, [agentProfiles]);

  const tabs: { key: string; label: string }[] = [
    { key: "all", label: "Total Overall" },
    ...agentProfiles.map(p => ({ key: p.name, label: p.name })),
  ];

  return (
    <Card className="py-4 sm:py-0 shadow-sm border-border">
      <CardHeader className="flex flex-col items-stretch border-b p-0! sm:flex-row bg-black/[0.01] dark:bg-white/[0.01]">
        <div className="flex flex-1 flex-col justify-center gap-1 px-6 pb-3 sm:pb-0 py-6">
          <CardTitle className="text-xl font-black">Token Consumption</CardTitle>
          <CardDescription className="font-semibold text-muted-foreground">
            Daily token usage across your agents
          </CardDescription>
        </div>

        {/* Tabs: Total + one per .env.local agent only */}
        <div className="flex border-t sm:border-t-0 sm:border-l border-border">
          {tabs.map(tab => (
            <button
              key={tab.key}
              data-active={selected === tab.key}
              onClick={() => setSelected(tab.key)}
              className="flex flex-1 flex-col justify-center gap-1 px-6 py-4 text-left border-r border-border last:border-r-0 data-[active=true]:bg-muted/50 sm:px-8 sm:py-6 transition-colors hover:bg-muted/30 whitespace-nowrap min-w-[140px]"
            >
              <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider">
                {tab.label}
              </span>
              <span className={`text-lg leading-none font-black sm:text-2xl ${tab.key === "all" ? "text-primary" : "text-foreground"}`}>
                {(tab.key === "all" ? totalTokens : (totalByProfile[tab.key] ?? 0)).toLocaleString()}
              </span>
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="px-2 sm:p-6 pt-6">
        {chartData.length > 0 ? (
          <ChartContainer config={chartConfig} className="aspect-auto h-[250px] w-full">
            <LineChart
              data={chartData}
              margin={{ left: 12, right: 12, top: 12, bottom: 12 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={12}
                minTickGap={32}
                tick={{ fontSize: 11, fill: "var(--muted-foreground)", fontWeight: 600 }}
                tickFormatter={v => new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickMargin={12}
                tick={{ fontSize: 11, fill: "var(--muted-foreground)", fontWeight: 600 }}
                tickFormatter={v => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    className="w-[180px] font-semibold shadow-xl border-border rounded-xl"
                    labelFormatter={v => new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  />
                }
              />
              <Line
                dataKey={selected}
                type="monotone"
                stroke={selected === "all" ? "var(--primary)" : `var(--color-${selected})`}
                strokeWidth={3}
                dot={{ r: 4, fill: "var(--background)", strokeWidth: 2 }}
                activeDot={{ r: 6, strokeWidth: 0 }}
                animationDuration={800}
              />
            </LineChart>
          </ChartContainer>
        ) : (
          <div className="w-full h-[250px] flex items-center justify-center text-sm font-bold text-muted-foreground">
            No trace data available in this time range.
          </div>
        )}
      </CardContent>
    </Card>
  )
}
