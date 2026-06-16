"use client";

import {
  ReactFlow, Background, Controls, MiniMap,
  useNodesState, useEdgesState, addEdge,
  ReactFlowProvider, useReactFlow,
  type Connection, type Node, type Edge, type ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useCallback, useEffect, useRef } from "react";
import { nodeTypes } from "./nodes";
import { WorkflowNode, WorkflowEdge } from "@/lib/workflow/types";

// ── Prop types ────────────────────────────────────────────────────────────────

interface Props {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  onNodeClick?: (node: WorkflowNode) => void;
  onWorkflowChange?: (nodes: WorkflowNode[], edges: WorkflowEdge[]) => void;
}

// ── Converters ────────────────────────────────────────────────────────────────

function toRFNodes(nodes: WorkflowNode[]): Node[] {
  return nodes.map((n) => ({
    id:       n.id,
    type:     n.type,
    position: n.position,
    data:     { label: n.label, config: n.config },
  }));
}

function toRFEdges(edges: WorkflowEdge[]): Edge[] {
  return edges.map((e) => ({
    id:       e.id,
    source:   e.source,
    target:   e.target,
    label:    e.label,
    animated: true,
    style:    { stroke: "#6366f1", strokeWidth: 1.5, strokeDasharray: "5 3" },
  }));
}

function rfNodesToWorkflow(rfNodes: Node[]): WorkflowNode[] {
  return rfNodes.map((n) => ({
    id:       n.id,
    type:     (n.type ?? "agent") as WorkflowNode["type"],
    label:    (n.data as { label: string }).label,
    position: n.position,
    config:   ((n.data as { config?: Record<string, unknown> }).config ?? {}) as WorkflowNode["config"],
  }));
}

function rfEdgesToWorkflow(rfEdges: Edge[]): WorkflowEdge[] {
  return rfEdges.map((e) => ({
    id:     e.id,
    source: e.source,
    target: e.target,
    label:  typeof e.label === "string" ? e.label : undefined,
  }));
}

// ── Inner flow component (inside ReactFlowProvider) ───────────────────────────

interface FlowInnerProps {
  propNodes: WorkflowNode[];
  propEdges: WorkflowEdge[];
  onNodeClick?: (node: WorkflowNode) => void;
  onWorkflowChange?: (nodes: WorkflowNode[], edges: WorkflowEdge[]) => void;
}

function FlowInner({ propNodes, propEdges, onNodeClick, onWorkflowChange }: FlowInnerProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(toRFNodes(propNodes));
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(toRFEdges(propEdges));
  const { fitView, getNodes, getEdges } = useReactFlow();
  const rfRef = useRef<ReactFlowInstance | null>(null);

  // Re-fit whenever props update (option switch, AI generation, etc.)
  useEffect(() => {
    setNodes(toRFNodes(propNodes));
    setEdges(toRFEdges(propEdges));
    const t = setTimeout(() => fitView({ padding: 0.15, duration: 350 }), 80);
    return () => clearTimeout(t);
  }, [propNodes, propEdges, setNodes, setEdges, fitView]);

  const onInit = useCallback((instance: ReactFlowInstance) => {
    rfRef.current = instance;
    setTimeout(() => instance.fitView({ padding: 0.15, duration: 350 }), 80);
  }, []);

  // ── Notify parent of current RF state ──────────────────────────────────────
  const notifyChange = useCallback(() => {
    if (!onWorkflowChange) return;
    onWorkflowChange(rfNodesToWorkflow(getNodes()), rfEdgesToWorkflow(getEdges()));
  }, [onWorkflowChange, getNodes, getEdges]);

  // ── Node drag end — safe to read final positions here ──────────────────────
  const handleNodeDragStop = useCallback(() => {
    notifyChange();
  }, [notifyChange]);

  // ── Edge connect ───────────────────────────────────────────────────────────
  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((eds) => addEdge({ ...connection, animated: true, style: { stroke: "#6366f1", strokeWidth: 1.5, strokeDasharray: "5 3" } }, eds));
      // Defer so React Flow state update has applied
      setTimeout(notifyChange, 0);
    },
    [setEdges, notifyChange]
  );

  // ── Node changes (deletions via Backspace) ─────────────────────────────────
  const handleNodesChange = useCallback(
    (changes: Parameters<typeof onNodesChange>[0]) => {
      onNodesChange(changes);
      if (changes.some((c) => c.type === "remove")) setTimeout(notifyChange, 0);
    },
    [onNodesChange, notifyChange]
  );

  // ── Edge changes (deletions via Backspace) ─────────────────────────────────
  const handleEdgesChange = useCallback(
    (changes: Parameters<typeof onEdgesChange>[0]) => {
      onEdgesChange(changes);
      if (changes.some((c) => c.type === "remove")) setTimeout(notifyChange, 0);
    },
    [onEdgesChange, notifyChange]
  );

  const handleNodeClick = useCallback(
    (_evt: React.MouseEvent, node: Node) => {
      const original = propNodes.find((n) => n.id === node.id);
      if (original && onNodeClick) onNodeClick(original);
    },
    [propNodes, onNodeClick]
  );

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onInit={onInit}
      onNodesChange={handleNodesChange}
      onEdgesChange={handleEdgesChange}
      onConnect={onConnect}
      onNodeClick={handleNodeClick}
      onNodeDragStop={handleNodeDragStop}
      nodeTypes={nodeTypes}
      minZoom={0.1}
      maxZoom={2}
      deleteKeyCode="Backspace"
      className="bg-muted/20"
    >
      <Background gap={18} size={1} color="hsl(215 20% 82%)" variant={"dots" as never} />
      <Controls className="!bg-card !border-border !shadow-md" />
      <MiniMap
        className="!bg-card !border !border-border !rounded-xl !shadow-md"
        nodeColor={(n) => {
          const t = n.type ?? "";
          if (t === "agent")          return "#6366f1";
          if (t === "conditional")    return "#f59e0b";
          if (t === "router")         return "#f97316";
          if (t === "api_call")       return "#3b82f6";
          if (t === "default_inputs") return "#10b981";
          return "#94a3b8";
        }}
        maskColor="hsl(215 20% 95% / 0.6)"
      />
    </ReactFlow>
  );
}

// ── Public component ──────────────────────────────────────────────────────────

export function WorkflowCanvas({ nodes: propNodes, edges: propEdges, onNodeClick, onWorkflowChange }: Props) {
  return (
    // absolute inset-0 ensures React Flow always has a measured container
    <div className="absolute inset-0">
      <ReactFlowProvider>
        <FlowInner
          propNodes={propNodes}
          propEdges={propEdges}
          onNodeClick={onNodeClick}
          onWorkflowChange={onWorkflowChange}
        />
      </ReactFlowProvider>
    </div>
  );
}
