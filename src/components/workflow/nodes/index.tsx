"use client";

import { Handle, Position, NodeProps } from "@xyflow/react";
import { Bot, GitBranch, Share2, Plug, Database, Link } from "lucide-react";
import { cn } from "@/lib/utils";

interface NodeData {
  label: string;
  config?: Record<string, unknown>;
  [key: string]: unknown;
}

function NodeShell({
  icon: Icon,
  label,
  badge,
  color,
  selected,
  children,
}: {
  icon: React.ElementType;
  label: string;
  badge: string;
  color: string;
  selected?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "min-w-[180px] max-w-[220px] rounded-xl border bg-card shadow-md transition-all",
        selected ? "ring-2 ring-primary ring-offset-1" : "hover:shadow-lg"
      )}
    >
      <Handle type="target" position={Position.Left} className="!w-2.5 !h-2.5 !bg-muted-foreground" />

      <div className="px-3 pt-2.5 pb-2">
        <div className={cn("flex items-center gap-1.5 text-[10px] font-semibold mb-1.5", color)}>
          <Icon className="w-3 h-3" />
          <span>{badge}</span>
        </div>
        <p className="text-[13px] font-semibold text-foreground leading-tight truncate">{label}</p>
        {children}
      </div>

      <Handle type="source" position={Position.Right} className="!w-2.5 !h-2.5 !bg-muted-foreground" />
    </div>
  );
}

export function AgentNode({ data, selected }: NodeProps) {
  const d = data as NodeData;
  return (
    <NodeShell icon={Bot} label={d.label} badge="Lyzr Agent" color="text-violet-500" selected={selected}>
      {d.config?.agentName ? (
        <p className="text-[10px] text-muted-foreground truncate mt-0.5">{String(d.config.agentName)}</p>
      ) : null}
    </NodeShell>
  );
}

export function ConditionalNode({ data, selected }: NodeProps) {
  const d = data as NodeData;
  return (
    <div className={cn("min-w-[160px] rounded-xl border bg-card shadow-md", selected && "ring-2 ring-primary ring-offset-1")}>
      <Handle type="target" position={Position.Left} className="!w-2.5 !h-2.5 !bg-muted-foreground" />
      <div className="px-3 pt-2.5 pb-2">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold mb-1.5 text-amber-500">
          <GitBranch className="w-3 h-3" />
          <span>Conditional</span>
        </div>
        <p className="text-[13px] font-semibold text-foreground leading-tight truncate">{d.label}</p>
        {d.config?.condition ? (
          <p className="text-[10px] text-muted-foreground mt-0.5 truncate font-mono">{String(d.config.condition)}</p>
        ) : null}
      </div>
      <Handle type="source" position={Position.Right} id="true" style={{ top: "35%" }} className="!w-2.5 !h-2.5 !bg-green-500" />
      <Handle type="source" position={Position.Right} id="false" style={{ top: "65%" }} className="!w-2.5 !h-2.5 !bg-red-400" />
    </div>
  );
}

export function RouterNode({ data, selected }: NodeProps) {
  const d = data as NodeData;
  return (
    <NodeShell icon={Share2} label={d.label} badge="Router" color="text-orange-500" selected={selected} />
  );
}

export function ApiCallNode({ data, selected }: NodeProps) {
  const d = data as NodeData;
  return (
    <NodeShell icon={Plug} label={d.label} badge="API Call" color="text-blue-500" selected={selected}>
      {d.config?.endpoint ? (
        <p className="text-[10px] text-muted-foreground mt-0.5 truncate font-mono">{String(d.config.method ?? "POST")} {String(d.config.endpoint)}</p>
      ) : null}
    </NodeShell>
  );
}

export function DefaultInputsNode({ data, selected }: NodeProps) {
  const d = data as NodeData;
  return (
    <NodeShell icon={Database} label={d.label} badge="Default Inputs" color="text-emerald-500" selected={selected} />
  );
}

export function A2ANode({ data, selected }: NodeProps) {
  const d = data as NodeData;
  return (
    <NodeShell icon={Link} label={d.label} badge="Agent to Agent" color="text-violet-400" selected={selected} />
  );
}

export const nodeTypes = {
  agent: AgentNode,
  conditional: ConditionalNode,
  router: RouterNode,
  api_call: ApiCallNode,
  default_inputs: DefaultInputsNode,
  a2a: A2ANode,
};
