"use client";

import { Bot, GitBranch, Share2, Plug, Database, Link } from "lucide-react";
import { NodeType } from "@/lib/workflow/types";
import { cn } from "@/lib/utils";

const NODE_PALETTE: { type: NodeType; label: string; description: string; icon: React.ElementType; color: string; bg: string }[] = [
  { type: "agent",          label: "Agent",          description: "Lyzr AI Agent",       icon: Bot,       color: "text-violet-500", bg: "bg-violet-500/10" },
  { type: "conditional",    label: "Conditional",    description: "Branching logic",      icon: GitBranch, color: "text-amber-500",  bg: "bg-amber-500/10"  },
  { type: "router",         label: "Router",         description: "Multi-path routing",   icon: Share2,    color: "text-orange-500", bg: "bg-orange-500/10" },
  { type: "api_call",       label: "API Call",       description: "External API request", icon: Plug,      color: "text-blue-500",   bg: "bg-blue-500/10"   },
  { type: "default_inputs", label: "Default Inputs", description: "Parameter inputs",     icon: Database,  color: "text-emerald-500",bg: "bg-emerald-500/10"},
  { type: "a2a",            label: "A2A",            description: "Agent to Agent",       icon: Link,      color: "text-violet-400", bg: "bg-violet-400/10" },
];

export function WorkflowSidebar() {
  const onDragStart = (e: React.DragEvent, type: NodeType) => {
    e.dataTransfer.setData("nodeType", type);
    e.dataTransfer.effectAllowed = "move";
  };

  return (
    <div className="w-64 border-r border-border bg-card flex flex-col shrink-0">
      <div className="px-4 py-3 border-b border-border">
        <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Drag Components</p>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {NODE_PALETTE.map(({ type, label, description, icon: Icon, color, bg }) => (
          <div
            key={type}
            draggable
            onDragStart={(e) => onDragStart(e, type)}
            className={cn(
              "flex items-center gap-3 p-3 rounded-xl border border-border cursor-grab active:cursor-grabbing",
              "hover:border-primary/40 hover:shadow-sm transition-all select-none",
              bg
            )}
          >
            <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center bg-background", color)}>
              <Icon className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[13px] font-semibold text-foreground">{label}</p>
              <p className="text-[11px] text-muted-foreground">{description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
