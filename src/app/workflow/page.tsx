"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Plus, Workflow, Clock, Layers, ArrowRight, Loader2, Trash2,
  MessageSquare, GitBranch,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type ConversationPhase = "discovery" | "design" | "generation" | "testing";

interface SessionRow {
  sessionId:      string;
  phase:          ConversationPhase;
  workflowId:     string | null;
  workflowName:   string | null;
  workflowNodes:  number;
  workflowStatus: string | null;
  createdAt:      string;
  updatedAt:      string;
}

// ── Phase colours ─────────────────────────────────────────────────────────────
const PHASE_COLOR: Record<ConversationPhase, string> = {
  discovery:  "bg-amber-500/10 text-amber-500",
  design:     "bg-blue-500/10 text-blue-500",
  generation: "bg-violet-500/10 text-violet-500",
  testing:    "bg-emerald-500/10 text-emerald-500",
};
const PHASE_LABEL: Record<ConversationPhase, string> = {
  discovery:  "Gathering Requirements",
  design:     "Designing",
  generation: "Generated",
  testing:    "Testing",
};

const STATUS_COLOR: Record<string, string> = {
  draft:  "bg-amber-500/10 text-amber-500",
  active: "bg-emerald-500/10 text-emerald-500",
};

// ── Component ─────────────────────────────────────────────────────────────────

export default function WorkflowListPage() {
  const router   = useRouter();
  const [sessions,  setSessions]  = useState<SessionRow[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [creating,  setCreating]  = useState(false);
  const [deleting,  setDeleting]  = useState<string | null>(null);
  const [tab,       setTab]       = useState<"sessions" | "workflows">("sessions");

  useEffect(() => {
    setLoading(true);
    fetch("/api/workflow/sessions")
      .then((r) => r.json())
      .then((d) => setSessions(d.sessions ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [tab]);

  const createNew = () => {
    setCreating(true);
    router.push(`/workflow/${crypto.randomUUID()}?new=1`);
  };

  const handleDelete = async (e: React.MouseEvent, session: SessionRow) => {
    e.stopPropagation();
    if (!confirm("Delete this workflow session and all its data? This cannot be undone.")) return;
    setDeleting(session.sessionId);
    try {
      // Delete linked workflow if it exists
      if (session.workflowId) {
        await fetch(`/api/workflow/${session.workflowId}`, { method: "DELETE" });
      }
      setSessions((prev) => prev.filter((s) => s.sessionId !== session.sessionId));
      toast.success("Session deleted.");
    } catch {
      toast.error("Failed to delete.");
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Workflows</h1>
          <p className="text-sm text-muted-foreground mt-1">
            AI-powered multi-agent workflow builder — all your sessions
          </p>
        </div>
        <button
          onClick={createNew}
          disabled={creating}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-60"
        >
          {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          New Workflow
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-border">
        <button
          onClick={() => setTab("sessions")}
          className={cn(
            "flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors",
            tab === "sessions"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          Chat Sessions
          {!loading && <span className="ml-1 text-[10px] bg-muted px-1.5 py-0.5 rounded-full">{sessions.length}</span>}
        </button>
        <button
          onClick={() => setTab("workflows")}
          className={cn(
            "flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors",
            tab === "workflows"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <GitBranch className="w-3.5 h-3.5" />
          Saved Workflows
          {!loading && (
            <span className="ml-1 text-[10px] bg-muted px-1.5 py-0.5 rounded-full">
              {sessions.filter(s => s.workflowId).length}
            </span>
          )}
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : sessions.length === 0 ? (
        <EmptyState onCreateNew={createNew} />
      ) : (
        <SessionGrid
          sessions={tab === "workflows" ? sessions.filter(s => s.workflowId) : sessions}
          onOpen={(s) => router.push(`/workflow/${s.sessionId}`)}
          onDelete={handleDelete}
          deleting={deleting}
          emptyMessage={tab === "workflows" ? "No saved workflows yet — start a new session to design one." : ""}
          onCreateNew={createNew}
        />
      )}
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function EmptyState({ onCreateNew }: { onCreateNew: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center h-64 border-2 border-dashed border-border rounded-2xl text-center"
    >
      <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-4">
        <Workflow className="w-7 h-7 text-muted-foreground" />
      </div>
      <p className="text-base font-semibold text-foreground mb-1">No workflow sessions yet</p>
      <p className="text-sm text-muted-foreground mb-5">
        Upload a scope file and chat with AI to design your first workflow
      </p>
      <button
        onClick={onCreateNew}
        className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:bg-primary/90 transition-colors"
      >
        <Plus className="w-4 h-4" /> Create Workflow
      </button>
    </motion.div>
  );
}

function SessionGrid({
  sessions, onOpen, onDelete, deleting, emptyMessage, onCreateNew,
}: {
  sessions: SessionRow[];
  onOpen: (s: SessionRow) => void;
  onDelete: (e: React.MouseEvent, s: SessionRow) => void;
  deleting: string | null;
  emptyMessage: string;
  onCreateNew: () => void;
}) {
  if (sessions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-40 text-center text-muted-foreground">
        <p className="text-sm">{emptyMessage}</p>
        <button onClick={onCreateNew} className="mt-3 text-sm text-primary hover:underline flex items-center gap-1">
          <Plus className="w-3.5 h-3.5" /> New Workflow
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <AnimatePresence>
        {sessions.map((s, i) => (
          <motion.div
            key={s.sessionId}
            layout
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ delay: i * 0.04 }}
            onClick={() => onOpen(s)}
            className="group relative border border-border rounded-2xl bg-card p-5 cursor-pointer hover:shadow-md hover:border-primary/30 transition-all"
          >
            {/* Delete */}
            <button
              onClick={(e) => onDelete(e, s)}
              disabled={deleting === s.sessionId}
              title="Delete session"
              className="absolute top-3 right-3 p-1.5 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all"
            >
              {deleting === s.sessionId
                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                : <Trash2 className="w-3.5 h-3.5" />
              }
            </button>

            {/* Icon + badges */}
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Workflow className="w-5 h-5 text-primary" />
              </div>
              <div className="flex flex-col gap-1 items-end mr-7">
                <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded-full", PHASE_COLOR[s.phase])}>
                  {PHASE_LABEL[s.phase]}
                </span>
                {s.workflowStatus && (
                  <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded-full", STATUS_COLOR[s.workflowStatus] ?? "bg-muted text-muted-foreground")}>
                    {s.workflowStatus}
                  </span>
                )}
              </div>
            </div>

            {/* Name */}
            <h3 className="font-semibold text-foreground mb-1 truncate">
              {s.workflowName ?? "Untitled Session"}
            </h3>

            {/* Session ID */}
            <p className="text-[11px] text-muted-foreground font-mono mb-3">
              {s.sessionId.slice(0, 18)}…
            </p>

            {/* Stats */}
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              {s.workflowNodes > 0 && (
                <span className="flex items-center gap-1">
                  <Layers className="w-3 h-3" />{s.workflowNodes} nodes
                </span>
              )}
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {s.updatedAt ? new Date(s.updatedAt).toLocaleDateString() : "—"}
              </span>
            </div>

            <div className="mt-3 flex items-center gap-1 text-xs text-primary opacity-0 group-hover:opacity-100 transition-opacity font-medium">
              Open <ArrowRight className="w-3 h-3" />
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
