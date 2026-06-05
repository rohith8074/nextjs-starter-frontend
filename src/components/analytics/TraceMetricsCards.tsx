"use client";

import React from "react";
import { DashboardMetrics } from "@/lib/api/traces";
import { Activity, Clock, ShieldCheck, Cpu } from "lucide-react";

interface MetricCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
}

function MetricCard({ title, value, icon }: MetricCardProps) {
  return (
    <div className="flex flex-col gap-3 p-5 rounded-2xl bg-card border border-border shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
      <div className="absolute -inset-4 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

      <div className="flex items-center justify-between z-10">
        <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{title}</p>
        <div className="p-2 rounded-xl bg-primary/10 text-primary">
          {icon}
        </div>
      </div>

      <div className="z-10">
        <h3 className="text-3xl font-black tracking-tight">{value}</h3>
      </div>
    </div>
  );
}

export function TraceMetricsCards({ metrics, isLoading }: { metrics: DashboardMetrics | null, isLoading: boolean }) {
  if (isLoading || !metrics) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-32 rounded-2xl bg-muted/20 animate-pulse border border-border" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <MetricCard
        title="Total Traces"
        value={metrics.total_traces.toLocaleString()}
        icon={<Activity className="w-5 h-5" />}
      />
      <MetricCard
        title="Success Rate"
        value={`${metrics.success_rate.toFixed(1)}%`}
        icon={<ShieldCheck className="w-5 h-5" />}
      />
      <MetricCard
        title="Avg Latency"
        value={`${(metrics.avg_latency_ms / 1000).toFixed(2)}s`}
        icon={<Clock className="w-5 h-5" />}
      />
      <MetricCard
        title="Token Usage"
        value={(metrics.total_tokens / 1000).toFixed(1) + "k"}
        icon={<Cpu className="w-5 h-5" />}
      />
    </div>
  );
}
