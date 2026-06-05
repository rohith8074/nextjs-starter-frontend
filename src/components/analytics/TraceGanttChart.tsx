"use client";

import React from "react";
import { GanttChartData } from "@/lib/api/traces";
import { Bot, Link, Cpu, Wrench, X, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface TraceGanttChartProps {
  data: GanttChartData | null;
  isLoading: boolean;
  onClose: () => void;
}

export function TraceGanttChart({ data, isLoading, onClose }: TraceGanttChartProps) {
  if (isLoading) {
    return (
      <div className="w-full bg-card border border-border rounded-2xl p-8 flex flex-col items-center justify-center min-h-[300px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary/50 mb-4" />
        <p className="text-sm font-semibold text-muted-foreground">Loading Gantt timeline...</p>
      </div>
    );
  }

  if (!data || data.spans.length === 0) return null;

  // Calculate timeline min/max bounds
  const minTime = Math.min(...data.spans.map(s => new Date(s.start_time).getTime()));
  const maxTime = Math.max(...data.spans.map(s => new Date(s.end_time).getTime()));
  const totalDuration = maxTime - minTime;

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
    <div className="w-full bg-card border border-border rounded-2xl overflow-hidden shadow-lg mt-6">
      <div className="px-5 py-4 border-b border-border flex items-center justify-between bg-black/[0.02] dark:bg-white/[0.02]">
        <div>
          <h3 className="font-black text-foreground">Trace Execution Timeline</h3>
          <p className="text-[11px] font-mono text-muted-foreground mt-0.5">ID: {data.trace_id}</p>
        </div>
        <button 
          onClick={onClose}
          className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5 text-muted-foreground" />
        </button>
      </div>

      <div className="p-6 overflow-x-auto">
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
          <div className="flex flex-col gap-3 relative">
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
              const widthPercent = Math.max((duration / totalDuration) * 100, 0.5); // Ensure at least tiny width
              
              // Simple nesting indentation (assuming spans are somewhat ordered)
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
                  <div className="flex-1 relative h-8 bg-transparent group-hover:bg-muted/30 transition-colors rounded-lg">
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
                      {/* Only show duration if bar is wide enough */}
                      {widthPercent > 10 && (
                        <span className="text-[9px] font-bold opacity-90 truncate mx-auto">
                          {duration}ms
                        </span>
                      )}
                    </div>
                    
                    {/* Tooltip via Group Hover */}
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
  );
}
