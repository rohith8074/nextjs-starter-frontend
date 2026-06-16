"use client";

import { useState, useEffect } from "react";
import { X, Save } from "lucide-react";
import { WorkflowNode } from "@/lib/workflow/types";

interface Props {
  node: WorkflowNode | null;
  onClose: () => void;
  onSave: (nodeId: string, updated: Partial<WorkflowNode>) => void;
}

export function NodeEditPanel({ node, onClose, onSave }: Props) {
  const [label, setLabel] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [tools, setTools] = useState("");
  const [condition, setCondition] = useState("");
  const [endpoint, setEndpoint] = useState("");

  useEffect(() => {
    if (!node) return;
    setLabel(node.label ?? "");
    setSystemPrompt(node.config?.systemPrompt ?? "");
    setTools((node.config?.tools ?? []).join(", "));
    setCondition(node.config?.condition ?? "");
    setEndpoint(node.config?.endpoint ?? "");
  }, [node]);

  if (!node) return null;

  const handleSave = () => {
    onSave(node.id, {
      label,
      config: {
        ...node.config,
        systemPrompt: systemPrompt || undefined,
        tools: tools ? tools.split(",").map((t) => t.trim()).filter(Boolean) : undefined,
        condition: condition || undefined,
        endpoint: endpoint || undefined,
      },
    });
    onClose();
  };

  return (
    <div className="w-72 border-l border-border bg-card flex flex-col shrink-0 overflow-y-auto">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div>
          <p className="text-sm font-semibold text-foreground">Edit Node</p>
          <p className="text-xs text-muted-foreground capitalize">{node.type.replace(/_/g, " ")}</p>
        </div>
        <button onClick={onClose} className="p-1 rounded-lg hover:bg-muted transition-colors">
          <X className="w-4 h-4 text-muted-foreground" />
        </button>
      </div>

      <div className="flex-1 p-4 space-y-4">
        <Field label="Label">
          <input value={label} onChange={(e) => setLabel(e.target.value)} className="input-base" />
        </Field>

        {(node.type === "agent" || node.type === "a2a") && (
          <>
            <Field label="System Prompt">
              <textarea
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                rows={5}
                className="input-base resize-none"
                placeholder="You are a..."
              />
            </Field>
            <Field label="Tools (comma-separated)">
              <input
                value={tools}
                onChange={(e) => setTools(e.target.value)}
                className="input-base"
                placeholder="read, write, memory"
              />
            </Field>
          </>
        )}

        {node.type === "conditional" && (
          <Field label="Condition">
            <input
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              className="input-base font-mono text-xs"
              placeholder="result.status === 'error'"
            />
          </Field>
        )}

        {node.type === "api_call" && (
          <Field label="Endpoint URL">
            <input value={endpoint} onChange={(e) => setEndpoint(e.target.value)} className="input-base" placeholder="https://api.example.com/v1/..." />
          </Field>
        )}
      </div>

      <div className="p-4 border-t border-border">
        <button
          onClick={handleSave}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          <Save className="w-3.5 h-3.5" /> Save Changes
        </button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</label>
      {children}
    </div>
  );
}
