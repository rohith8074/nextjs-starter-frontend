"use client";

import React, { useEffect } from "react";
import { GanttChartData } from "@/lib/api/traces";
import { Bot, Link, Cpu, Wrench, X, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend 
} from "recharts";

interface TraceDetailModalProps {
  data: GanttChartData | null;
  isLoading: boolean;
  onClose: () => void;
}

export function TraceDetailModal({ data, isLoading, onClose }: TraceDetailModalProps) {
  // Prevent body scroll when open
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = "auto"; };
  }, []);

  if (isLoading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
        <div className="bg-card border border-border shadow-2xl rounded-2xl p-8 flex flex-col items-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
          <p className="text-sm font-bold text-foreground">Fetching trace intelligence...</p>
        </div>
      </div>
    );
  }

  if (!data || data.spans.length === 0) return null;

  const minTime = Math.min(...data.spans.map(s => new Date(s.start_time).getTime()));
  const maxTime = Math.max(...data.spans.map(s => new Date(s.end_time).getTime()));
  const totalDuration = maxTime - minTime;

  // Compute metrics for micro charts
  let totalLlmTime = 0, totalToolTime = 0, totalAgentTime = 0;
  
  const tokenData: { name: string; tokens: number }[] = [];

  data.spans.forEach(span => {
    const dur = new Date(span.end_time).getTime() - new Date(span.start_time).getTime();
    if (span.type === "llm") totalLlmTime += dur;
    else if (span.type === "tool") totalToolTime += dur;
    else totalAgentTime += dur;

    if (span.metadata?.tokens) {
      tokenData.push({
        name: span.name.substring(0, 15) + (span.name.length > 15 ? "..." : ""),
        tokens: span.metadata.tokens
      });
    }
  });

  const durationPieData = [
    { name: "LLM Processing", value: totalLlmTime },
    { name: "Tool Execution", value: totalToolTime },
    { name: "Agent Overhead", value: totalAgentTime }
  ].filter(d => d.value > 0);

  const PIE_COLORS = ["#8b5cf6", "#3b82f6", "#10b981", "#f97316"];

  const getIcon = (type: string) => {
    switch (type) {
      case "agent": return <Bot className="w-3.5 h-3.5" />;
      case "llm": return <Cpu className="w-3.5 h-3.5" />;
      case "tool": return <Wrench className="w-3.5 h-3.5" />;
      case "chain": return <Link className="w-3.5 h-3.5" />;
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-12 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
      
      {/* Modal Container */}
      <div className="w-full h-full max-w-7xl bg-card border border-border shadow-2xl rounded-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-black/[0.02] dark:bg-white/[0.02]">
          <div>
            <h2 className="text-xl font-black text-foreground">Trace Detail Analysis</h2>
            <div className="flex items-center gap-3 mt-1">
              <p className="text-xs font-mono text-muted-foreground uppercase">ID: {data.trace_id}</p>
              <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
              <p className="text-xs font-bold text-muted-foreground">Total Duration: {totalDuration}ms</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-xl border border-border bg-background hover:bg-muted transition-colors flex items-center gap-2 text-xs font-bold text-muted-foreground"
          >
            <X className="w-4 h-4" /> Close
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-8">
          
          {/* Micro Charts Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Duration Breakdown */}
            <div className="bg-background border border-border rounded-xl p-5 shadow-sm">
              <h3 className="text-sm font-black text-foreground mb-4">Time Allocation</h3>
              <div className="h-[200px]">
                {durationPieData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={durationPieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={75}
                        paddingAngle={4}
                        dataKey="value"
                        stroke="none"
                      >
                        {durationPieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <RechartsTooltip 
                        formatter={(value: number) => [`${value}ms`, 'Duration']}
                        contentStyle={{ borderRadius: "12px", border: "1px solid var(--border)", fontWeight: 700 }}
                      />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: "11px", fontWeight: 700 }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-sm font-bold text-muted-foreground">No duration data</div>
                )}
              </div>
            </div>

            {/* Token Usage by Span */}
            <div className="bg-background border border-border rounded-xl p-5 shadow-sm">
              <h3 className="text-sm font-black text-foreground mb-4">Token Consumption</h3>
              <div className="h-[200px]">
                {tokenData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={tokenData} layout="vertical" margin={{ top: 0, right: 20, left: 20, bottom: 0 }}>
                      <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "var(--muted-foreground)", fontWeight: 600 }} />
                      <YAxis type="category" dataKey="name" width={100} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "var(--muted-foreground)", fontWeight: 600 }} />
                      <RechartsTooltip 
                        contentStyle={{ borderRadius: "12px", border: "1px solid var(--border)", fontWeight: 700 }}
                      />
                      <Bar dataKey="tokens" fill="var(--primary)" radius={[0, 4, 4, 0]} barSize={20} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-sm font-bold text-muted-foreground">No token data in this trace</div>
                )}
              </div>
            </div>

          </div>

          {/* Gantt Chart Section */}
          <div className="bg-background border border-border rounded-xl p-5 shadow-sm">
            <h3 className="text-sm font-black text-foreground mb-6">Execution Critical Path (Gantt)</h3>
            
            <div className="overflow-x-auto">
              <div className="min-w-[600px] relative">
                
                {/* Timeline Header (Axis) */}
                <div className="flex border-b border-border/50 pb-2 mb-4 relative h-6">
                  <div className="absolute left-[200px] right-0 flex justify-between text-[10px] font-bold text-muted-foreground">
                    <span>0ms</span>
                    <span>{(totalDuration / 2).toFixed(0)}ms</span>
                    <span>{totalDuration}ms</span>
                  </div>
                </div>

                {/* Spans */}
                <div className="flex flex-col gap-3 relative pb-4">
                  {/* Background grid lines */}
                  <div className="absolute top-0 bottom-0 left-[200px] right-0 flex justify-between pointer-events-none">
                    <div className="w-px h-full bg-border/30" />
                    <div className="w-px h-full bg-border/30" />
                    <div className="w-px h-full bg-border/30" />
                  </div>

                  {data.spans.map((span) => {
                    const startOffset = new Date(span.start_time).getTime() - minTime;
                    const duration = new Date(span.end_time).getTime() - new Date(span.start_time).getTime();
                    
                    const leftPercent = (startOffset / totalDuration) * 100;
                    const widthPercent = Math.max((duration / totalDuration) * 100, 0.5);
                    
                    const depth = span.parent_id ? 1 : 0;

                    return (
                      <div key={span.id} className="flex items-center group relative z-10">
                        {/* Left Label */}
                        <div 
                          className="w-[200px] flex-shrink-0 pr-4 flex items-center gap-2"
                          style={{ paddingLeft: `${depth * 16}px` }}
                        >
                          <div className={cn("p-1.5 rounded-md", getColor(span.type, span.status))}>
                            {getIcon(span.type)}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs font-bold truncate text-foreground">{span.name}</span>
                            <span className="text-[9px] font-mono text-muted-foreground uppercase">{span.type}</span>
                          </div>
                        </div>

                        {/* Gantt Bar */}
                        <div className="flex-1 relative h-8 bg-muted/10 group-hover:bg-muted/30 transition-colors rounded-lg">
                          <div 
                            className={cn(
                              "absolute top-1.5 bottom-1.5 rounded-full shadow-sm flex items-center px-2 min-w-[20px] transition-all",
                              getColor(span.type, span.status)
                            )}
                            style={{
                              left: `${leftPercent}%`,
                              width: `${widthPercent}%`
                            }}
                          >
                            {widthPercent > 10 && (
                              <span className="text-[9px] font-bold opacity-90 truncate mx-auto">
                                {duration}ms
                              </span>
                            )}
                          </div>
                          
                          {/* Tooltip */}
                          <div className="absolute hidden group-hover:flex flex-col bg-popover text-popover-foreground border border-border shadow-xl p-3 rounded-xl z-50 w-48 text-xs -top-2 left-1/2 -translate-x-1/2 -translate-y-full">
                            <span className="font-bold mb-1">{span.name}</span>
                            <div className="flex justify-between text-[10px] text-muted-foreground">
                              <span>Duration:</span>
                              <span className="font-mono font-bold text-foreground">{duration}ms</span>
                            </div>
                            {span.metadata?.tokens && (
                              <div className="flex justify-between text-[10px] text-muted-foreground mt-0.5">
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
          </div>

        </div>
      </div>
    </div>
  );
}
