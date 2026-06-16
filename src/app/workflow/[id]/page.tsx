"use client";

import { useState, useEffect, useCallback, use } from "react";
import { useSearchParams } from "next/navigation";
import { Play, Save, Loader2, GitBranch } from "lucide-react";
import { WorkflowCanvas }  from "@/components/workflow/WorkflowCanvas";
import { WorkflowChat }    from "@/components/workflow/WorkflowChat";
import { NodeEditPanel }   from "@/components/workflow/NodeEditPanel";
import { useJobPolling }   from "@/hooks/use-job-polling";
import { WorkflowDefinition, WorkflowNode, WorkflowEdge, ConversationPhase } from "@/lib/workflow/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const EMPTY: WorkflowDefinition = {
  name: "New Workflow", description: "", nodes: [], edges: [],
  agentFiles: {}, sessionId: "", status: "draft",
};

const PHASE_COLOR: Record<ConversationPhase, string> = {
  discovery:  "bg-amber-500/10 text-amber-500",
  design:     "bg-blue-500/10 text-blue-500",
  generation: "bg-violet-500/10 text-violet-500",
  testing:    "bg-emerald-500/10 text-emerald-500",
};

export default function WorkflowEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: sessionId } = use(params);
  const searchParams = useSearchParams();
  const isNew = searchParams.get("new") === "1";

  const [workflow,       setWorkflow]       = useState<WorkflowDefinition>({ ...EMPTY, sessionId });
  const [selectedNode,   setSelectedNode]   = useState<WorkflowNode | null>(null);
  const [phase,          setPhase]          = useState<ConversationPhase>("discovery");
  const [saving,         setSaving]         = useState(false);
  const [pendingUiEdit,  setPendingUiEdit]  = useState<string | undefined>();
  const [canvasKey,      setCanvasKey]      = useState(0);
  const [options,        setOptions]        = useState<WorkflowDefinition[]>([]);
  const [selectedOption, setSelectedOption] = useState(0);
  const [runResult,      setRunResult]      = useState<string | undefined>();

  const { state: runState, startPolling } = useJobPolling(2000);
  const isRunning = runState.status === "pending" || runState.status === "processing";

  // ── Load workflow + options on mount ───────────────────────────────────────
  useEffect(() => {
    if (isNew) return;
    // Load primary workflow for canvas
    fetch(`/api/workflow/${sessionId}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.workflow) {
          setWorkflow(d.workflow);
          setCanvasKey((k) => k + 1);
        }
      })
      .catch(() => {});
    // Load all parsed options for the option tab bar
    fetch(`/api/workflow/options/${sessionId}`)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.options) && d.options.length > 0) {
          setOptions(d.options);
        }
      })
      .catch(() => {});
  }, [sessionId, isNew]);

  // ── When AI generates / updates a workflow ────────────────────────────────
  const handleWorkflowGenerated = useCallback((generated: WorkflowDefinition) => {
    setWorkflow(generated);
    setCanvasKey((k) => k + 1);
    // Refresh options list after new generation
    fetch(`/api/workflow/options/${sessionId}`)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.options) && d.options.length > 0) {
          setOptions(d.options);
          // Reset to option 0 view
          setSelectedOption(0);
        }
      })
      .catch(() => {});
    if (generated.id) {
      toast.success(generated.status === "draft" ? "Draft workflow saved." : "Workflow generated and saved.");
    }
  }, [sessionId]);

  // ── Option tab switch ─────────────────────────────────────────────────────
  const handleOptionSelect = useCallback((opt: WorkflowDefinition, idx: number) => {
    setWorkflow(opt);
    setSelectedOption(idx);
    setCanvasKey((k) => k + 1);
  }, []);

  // ── Canvas node edits ─────────────────────────────────────────────────────
  const handleNodeSave = useCallback((nodeId: string, updated: Partial<WorkflowNode>) => {
    setWorkflow((prev) => {
      const nodes = prev.nodes.map((n) =>
        n.id === nodeId ? { ...n, ...updated, config: { ...n.config, ...updated.config } } : n
      );
      setPendingUiEdit(JSON.stringify({ nodeId, changes: updated }));
      return { ...prev, nodes };
    });
    setSelectedNode(null);
  }, []);

  const handleCanvasChange = useCallback((nodes: WorkflowNode[], edges: WorkflowEdge[]) => {
    setWorkflow((prev) => ({ ...prev, nodes, edges }));
  }, []);

  // ── Save to DB ────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!workflow.id) return;
    setSaving(true);
    try {
      await fetch(`/api/workflow/${workflow.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nodes: workflow.nodes, edges: workflow.edges, agentFiles: workflow.agentFiles }),
      });
      toast.success("Workflow saved.");
    } catch {
      toast.error("Failed to save.");
    } finally {
      setSaving(false);
    }
  };

  // ── Run workflow (works for saved and unsaved options) ───────────────────
  const handleRun = async () => {
    if (!workflow.nodes.length) {
      toast.error("No workflow to run — select an option first.");
      return;
    }
    setRunResult(undefined);
    try {
      // If saved to DB, use the persisted run endpoint; otherwise run inline
      const [url, body] = workflow.id
        ? [`/api/workflow/run/${workflow.id}`, JSON.stringify({})]
        : [`/api/workflow/run-inline`, JSON.stringify({ workflow })];

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
      const { jobId, error } = await res.json() as { jobId?: string; error?: string };
      if (!jobId) { toast.error(error ?? "Failed to start run"); return; }

      startPolling(
        jobId,
        (result) => {
          toast.success("Test run complete.");
          setRunResult(result.response);
        },
        (err) => toast.error(`Run failed: ${err}`)
      );
    } catch (e) {
      toast.error(`Run error: ${(e as Error).message}`);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">

      {/* ── Top bar ───────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-card shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-foreground truncate max-w-[240px]">
            {workflow.name || "New Workflow"}
          </span>
          <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full capitalize", PHASE_COLOR[phase])}>
            {phase}
          </span>
          {workflow.status === "draft" && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500">draft</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {workflow.nodes.length > 0 && (
            <>
              <button
                onClick={handleRun}
                disabled={isRunning}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 text-white text-xs font-medium hover:bg-emerald-600 disabled:opacity-60 transition-colors"
              >
                {isRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                {isRunning ? runState.step : `Run${options.length > 1 ? ` Option ${selectedOption + 1}` : ""}`}
              </button>
              {workflow.id && (
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted transition-colors"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  Save
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* ── Main layout ───────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* Center: canvas + option tabs */}
        <div className="flex-1 flex flex-col overflow-hidden">

          {/* Option tab strip — only shown when there are multiple options */}
          {options.length > 1 && (
            <div className="flex items-center gap-1 px-3 py-1.5 border-b border-border bg-card/80 shrink-0">
              <GitBranch className="w-3.5 h-3.5 text-muted-foreground mr-1" />
              {options.map((opt, i) => (
                <button
                  key={i}
                  onClick={() => handleOptionSelect(opt, i)}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-all",
                    selectedOption === i
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                >
                  <span className={cn(
                    "w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold",
                    selectedOption === i ? "bg-white/20" : "bg-muted"
                  )}>
                    {i + 1}
                  </span>
                  <span className="truncate max-w-[120px]">{opt.name}</span>
                  <span className="text-[10px] opacity-60 shrink-0">{opt.nodes.length}N</span>
                </button>
              ))}
            </div>
          )}

          {/* React Flow Canvas — relative so WorkflowCanvas absolute inset-0 works */}
          <div className="flex-1 min-h-0 relative overflow-hidden">
            <WorkflowCanvas
              key={canvasKey}
              nodes={workflow.nodes}
              edges={workflow.edges}
              onNodeClick={setSelectedNode}
              onWorkflowChange={handleCanvasChange}
            />
          </div>
        </div>

        {/* Right: AI chat panel + node edit overlay */}
        <div className="w-80 border-l border-border flex flex-col relative overflow-hidden shrink-0">
          {selectedNode && (
            <div className="absolute inset-0 z-10 bg-card flex flex-col">
              <NodeEditPanel
                node={selectedNode}
                onClose={() => setSelectedNode(null)}
                onSave={handleNodeSave}
              />
            </div>
          )}
          <WorkflowChat
            sessionId={sessionId}
            onWorkflowGenerated={handleWorkflowGenerated}
            onPhaseChange={setPhase}
            onRunWorkflow={handleRun}
            workflowReady={workflow.nodes.length > 0}
            pendingUiEdit={pendingUiEdit}
            onUiEditSent={() => setPendingUiEdit(undefined)}
            currentWorkflow={workflow}
            runResult={runResult}
          />
        </div>
      </div>
    </div>
  );
}
