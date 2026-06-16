"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  Send, Loader2, Upload, Bot, User, Play,
  Activity, MessageSquare, PlusCircle,
  CheckCircle2, ArrowRight, AlertCircle, Zap, Circle, Layers, GitBranch,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { WorkflowDefinition, ConversationPhase } from "@/lib/workflow/types";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// ── Types ─────────────────────────────────────────────────────────────────────

interface Message { role: "user" | "assistant"; content: string }
interface LiveStep { text: string; ts: string }

// ── Strip raw JSON blocks before display ──────────────────────────────────────

function stripWorkflowJson(content: string): string {
  // Find the first WORKFLOW_OPTION / WORKFLOW_JSON marker
  const markerIdx = content.search(/WORKFLOW_OPTION_\d+:|WORKFLOW_JSON:|AGENT_FILES:/);
  if (markerIdx === -1) return content;
  const before = content.slice(0, markerIdx).trim();
  // Count how many option blocks were stripped
  const optCount = (content.match(/WORKFLOW_OPTION_\d+:/g) ?? []).length;
  const tag = optCount > 0
    ? `\n\n> *${optCount} workflow option${optCount > 1 ? 's' : ''} generated — use the tabs above the canvas to switch between them.*`
    : "\n\n> *Workflow JSON generated — see canvas.*";
  return before + tag;
}

// ── Markdown renderer ─────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const MD = ReactMarkdown as any;
function MarkdownMessage({ content }: { content: string }) {
  return (
    // overflow-x-auto lets markdown tables scroll horizontally in the narrow panel
    <div className="overflow-x-auto">
      <div className="prose prose-sm max-w-none dark:prose-invert [&_table]:text-xs [&_th]:py-1 [&_td]:py-1 [&_p]:mb-2 [&_ul]:mb-2">
        <MD remarkPlugins={[remarkGfm]}>{stripWorkflowJson(content)}</MD>
      </div>
    </div>
  );
}

// ── Inline STEPS card (shown in chat view while agent is working) ─────────────

function StepsCard({ steps }: { steps: LiveStep[] }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3 space-y-2 max-w-[85%]">
      <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
        Steps
      </div>
      <div className="space-y-1.5">
        {steps.map((step, i) => {
          const isDone    = i < steps.length - 1;
          const isCurrent = i === steps.length - 1;
          return (
            <div key={i} className={cn(
              "flex items-center gap-2 text-xs",
              isDone ? "text-muted-foreground/50 line-through" : "text-foreground"
            )}>
              {isDone ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              ) : isCurrent ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-primary shrink-0" />
              ) : (
                <Circle className="w-3.5 h-3.5 text-muted-foreground/30 shrink-0" />
              )}
              <span className="truncate">{step.text}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Workflow option selection cards ───────────────────────────────────────────

function WorkflowOptionCards({
  options,
  onSelect,
}: {
  options: WorkflowDefinition[];
  onSelect: (wf: WorkflowDefinition, idx: number) => void;
}) {
  const [selected, setSelected] = useState<number>(0);
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
        <GitBranch className="w-3 h-3" />
        Workflow Options
      </div>
      {options.map((wf, i) => (
        <button
          key={i}
          onClick={() => { setSelected(i); onSelect(wf, i); }}
          className={cn(
            "w-full text-left rounded-xl border p-3 transition-all",
            selected === i
              ? "border-primary bg-primary/5 ring-1 ring-primary/20"
              : "border-border bg-card hover:border-primary/40"
          )}
        >
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-primary/10 text-primary">
              Option {i + 1}
            </span>
            {wf.id && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600">saved</span>
            )}
            {selected === i && (
              <CheckCircle2 className="w-3.5 h-3.5 text-primary ml-auto shrink-0" />
            )}
          </div>
          <p className="text-xs font-semibold text-foreground truncate">{wf.name}</p>
          {wf.description && (
            <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">{wf.description}</p>
          )}
          <div className="flex gap-3 mt-2 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-0.5">
              <Layers className="w-3 h-3" />{wf.nodes.length} nodes
            </span>
            <span>{wf.edges.length} edges</span>
          </div>
        </button>
      ))}
    </div>
  );
}

// ── Log step row (used in logs panel) ────────────────────────────────────────

function LogRow({ step }: { step: LiveStep }) {
  const isTransition = step.text.startsWith("Phase transition:");
  const isGenerated  = step.text.startsWith("Workflow generated");
  const isDone       = step.text.includes("→ done");
  const isError      = /error|failed/i.test(step.text);
  const time = new Date(step.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  const Icon = isError ? AlertCircle
    : isTransition ? ArrowRight
    : isGenerated ? Zap
    : isDone ? CheckCircle2
    : Circle;

  const iconCls = isError ? "text-destructive"
    : isTransition ? "text-blue-500"
    : isGenerated ? "text-violet-500"
    : isDone ? "text-emerald-500"
    : "text-muted-foreground/40";

  return (
    <div className="flex items-center gap-2 py-1.5 border-b border-border/30 last:border-0">
      <Icon className={cn("w-3 h-3 shrink-0", iconCls)} />
      <span className={cn("text-[11px] flex-1", isError ? "text-destructive" : "text-muted-foreground")}>
        {step.text}
      </span>
      <span className="text-[10px] text-muted-foreground/50 shrink-0">{time}</span>
    </div>
  );
}

// ── Constants ─────────────────────────────────────────────────────────────────

const PHASE_LABELS: Record<ConversationPhase, string> = {
  discovery:  "Gathering Requirements",
  design:     "Designing Workflow",
  generation: "Generating Artifacts",
  testing:    "Testing Workflow",
};

const PHASE_COLOR: Record<ConversationPhase, string> = {
  discovery:  "bg-amber-500/10 text-amber-500",
  design:     "bg-blue-500/10 text-blue-500",
  generation: "bg-violet-500/10 text-violet-500",
  testing:    "bg-emerald-500/10 text-emerald-500",
};

// ── Props ─────────────────────────────────────────────────────────────────────

interface Props {
  sessionId: string;
  onWorkflowGenerated?: (workflow: WorkflowDefinition) => void;
  onPhaseChange?: (phase: ConversationPhase) => void;
  onRunWorkflow?: () => void;
  workflowReady?: boolean;
  pendingUiEdit?: string;
  onUiEditSent?: () => void;
  /** Current workflow state from the canvas — agent will see this as context */
  currentWorkflow?: WorkflowDefinition;
  /** When set, injects a run-result message into the chat */
  runResult?: string;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function WorkflowChat({
  sessionId, onWorkflowGenerated, onPhaseChange,
  onRunWorkflow, workflowReady, pendingUiEdit, onUiEditSent,
  currentWorkflow, runResult,
}: Props) {
  const router = useRouter();

  const [messages,      setMessages]      = useState<Message[]>([]);
  const [input,         setInput]         = useState("");
  const [phase,         setPhase]         = useState<ConversationPhase>("discovery");
  const [scopeContent,  setScopeContent]  = useState("");
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [isLoading,     setIsLoading]     = useState(false);
  const [view,          setView]          = useState<"chat" | "logs">("chat");

  // Steps for the CURRENT message (shown inline in chat as a STEPS card)
  const [currentSteps,  setCurrentSteps]  = useState<LiveStep[]>([]);
  // All steps ever accumulated this session (shown in logs panel)
  const [allSteps,      setAllSteps]      = useState<LiveStep[]>([]);
  // Workflow options from the latest architect response
  const [latestOptions, setLatestOptions] = useState<WorkflowDefinition[]>([]);

  const fileRef   = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const logBottom = useRef<HTMLDivElement>(null);
  const abortRef  = useRef<AbortController | null>(null);

  // ── Load chat history ────────────────────────────────────────────────────
  useEffect(() => {
    fetch(`/api/workflow/chat-history/${sessionId}`)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.messages) && d.messages.length > 0) {
          setMessages(d.messages.map((m: { role: string; content: string }) => ({
            role: m.role as "user" | "assistant",
            content: m.content,
          })));
          const last = d.messages[d.messages.length - 1];
          if (last?.phase) setPhase(last.phase as ConversationPhase);
        } else {
          setMessages([{
            role: "assistant",
            content: "Hi! Upload a `scope.md` file or describe your project and I'll help you design a multi-agent workflow.",
          }]);
        }
      })
      .catch(() => {
        setMessages([{
          role: "assistant",
          content: "Hi! Upload a `scope.md` file or describe your project and I'll help you design a multi-agent workflow.",
        }]);
      })
      .finally(() => setHistoryLoaded(true));
  }, [sessionId]);

  // Load historical audit logs into allSteps on mount
  useEffect(() => {
    fetch(`/api/workflow/audit/${sessionId}`)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.logs) && d.logs.length > 0) {
          setAllSteps(d.logs.map((l: {
            type: string; agentName?: string; phase?: string; toPhase?: string;
            details?: string; error?: string; durationMs?: number; timestamp: string;
          }) => {
            let text = "";
            if (l.type === "agent_call")        text = `${l.agentName} → done (${l.durationMs ?? "?"}ms)`;
            else if (l.type === "phase_transition") text = `Phase transition: ${l.phase} → ${l.toPhase}`;
            else if (l.type === "workflow_generated") text = `Workflow generated — ${l.details}`;
            else if (l.type === "error")        text = `Error: ${l.agentName} — ${l.error}`;
            return { text, ts: l.timestamp };
          }));
        }
      })
      .catch(() => {});
  }, [sessionId]);

  // Scroll on new messages / log steps
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, currentSteps]);
  useEffect(() => { logBottom.current?.scrollIntoView({ behavior: "smooth" }); }, [allSteps]);

  // Auto-send pending UI edits from canvas
  useEffect(() => {
    if (pendingUiEdit && !isLoading && historyLoaded) {
      sendMessage(`UI_EDIT: ${pendingUiEdit}`);
      onUiEditSent?.();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingUiEdit, historyLoaded]);

  // Inject run results as an assistant message when parent signals completion
  useEffect(() => {
    if (!runResult) return;
    setMessages((prev) => [
      ...prev,
      { role: "assistant", content: `**Test Run Results**\n\n${runResult}` },
    ]);
  }, [runResult]);

  // ── SSE streaming ────────────────────────────────────────────────────────
  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || isLoading) return;

    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setInput("");
    setIsLoading(true);
    setCurrentSteps([]);
    setLatestOptions([]);

    abortRef.current = new AbortController();

    try {
      // Include current canvas state so agent can see manual edits
      const workflowSnapshot = currentWorkflow && currentWorkflow.nodes.length > 0
        ? {
            name:  currentWorkflow.name,
            nodes: currentWorkflow.nodes.map((n) => ({ id: n.id, type: n.type, label: n.label, config: n.config })),
            edges: currentWorkflow.edges.map((e) => ({ id: e.id, source: e.source, target: e.target })),
          }
        : undefined;

      const res = await fetch("/api/workflow/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, sessionId, scopeContent: scopeContent || undefined, workflowSnapshot }),
        signal: abortRef.current.signal,
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const reader  = res.body!.getReader();
      const decoder = new TextDecoder();
      let   buffer  = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const ev = JSON.parse(line.slice(6)) as {
              type: "phase" | "done" | "error";
              data: unknown;
            };

            if (ev.type === "phase") {
              const step: LiveStep = { text: ev.data as string, ts: new Date().toISOString() };
              // Add to inline steps card (current message)
              setCurrentSteps((prev) => [...prev, step]);
              // Add to all-steps log panel
              setAllSteps((prev) => [...prev, step]);

            } else if (ev.type === "done") {
              const result = ev.data as {
                response: string;
                workflow?: WorkflowDefinition;
                options?: WorkflowDefinition[];
                phaseTransition?: ConversationPhase;
              };
              // Replace the steps card with the final assistant message
              setCurrentSteps([]);
              setMessages((prev) => [...prev, { role: "assistant", content: result.response }]);
              // Show option cards if architect returned multiple options
              setLatestOptions(result.options && result.options.length > 0 ? result.options : []);
              // Auto-display option 1 (or the generated workflow) on canvas
              if (result.workflow) onWorkflowGenerated?.(result.workflow);
              if (result.phaseTransition) {
                setPhase(result.phaseTransition);
                onPhaseChange?.(result.phaseTransition);
                // Clear options once we advance to generation/testing
                if (result.phaseTransition === "generation" || result.phaseTransition === "testing") {
                  setLatestOptions([]);
                }
              }

            } else if (ev.type === "error") {
              setCurrentSteps([]);
              setMessages((prev) => [...prev, { role: "assistant", content: `Error: ${String(ev.data)}` }]);
            }
          } catch { /* skip malformed line */ }
        }
      }
    } catch (err: unknown) {
      if ((err as { name?: string }).name !== "AbortError") {
        setCurrentSteps([]);
        setMessages((prev) => [...prev, { role: "assistant", content: `Error: ${(err as Error).message}` }]);
      }
    } finally {
      setIsLoading(false);
      abortRef.current = null;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, sessionId, scopeContent]);

  const handleScopeUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result as string;
      setScopeContent(content);
      sendMessage(`I've uploaded my scope file (${file.name}). Here is the content:\n\n${content}`);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleNewChat = () => router.push(`/workflow/${crypto.randomUUID()}?new=1`);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full overflow-hidden">

      {/* ── Sidebar header ──────────────────────────────────────────────── */}
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-border bg-card shrink-0">
        <Bot className="w-3.5 h-3.5 text-primary shrink-0" />
        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">AI Agent</span>
        <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full ml-1 shrink-0", PHASE_COLOR[phase])}>
          {PHASE_LABELS[phase]}
        </span>
        <div className="ml-auto flex items-center gap-1 shrink-0">
          <button
            onClick={() => setView(view === "chat" ? "logs" : "chat")}
            title={view === "chat" ? "View all agent logs" : "Back to chat"}
            className={cn(
              "p-1 rounded-md transition-colors",
              view === "logs"
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            {view === "logs" ? <MessageSquare className="w-3.5 h-3.5" /> : <Activity className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={handleNewChat}
            title="New chat"
            className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <PlusCircle className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {view === "logs" ? (
        /* ── All Logs Panel ─────────────────────────────────────────────── */
        <div className="flex-1 overflow-y-auto min-h-0 px-3 pt-3 pb-3">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
            Agent Activity Log
          </p>
          {allSteps.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-24 text-center">
              <Activity className="w-5 h-5 text-muted-foreground/30 mb-2" />
              <p className="text-xs text-muted-foreground">No activity yet.</p>
              <p className="text-[10px] text-muted-foreground/50 mt-0.5">Send a message to see agent steps here.</p>
            </div>
          ) : (
            <>
              {allSteps.map((step, i) => <LogRow key={i} step={step} />)}
              {isLoading && currentSteps.length > 0 && (
                <div className="flex items-center gap-2 py-1.5">
                  <Loader2 className="w-3 h-3 animate-spin text-primary shrink-0" />
                  <span className="text-[11px] text-muted-foreground">
                    {currentSteps[currentSteps.length - 1]?.text ?? "Working…"}
                  </span>
                </div>
              )}
            </>
          )}
          <div ref={logBottom} />
        </div>

      ) : (
        /* ── Chat View ────────────────────────────────────────────────────── */
        <div className="flex-1 overflow-y-auto min-h-0 px-3 py-3 space-y-3">
          {!historyLoaded ? (
            <div className="flex items-center justify-center h-16">
              <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              {messages.map((msg, i) => (
                <div key={i} className={cn("flex gap-2", msg.role === "user" ? "justify-end" : "justify-start")}>
                  {msg.role === "assistant" && (
                    <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-3.5 h-3.5 text-primary" />
                    </div>
                  )}
                  <div className={cn(
                    "rounded-xl px-3 py-2 text-sm leading-relaxed min-w-0",
                    msg.role === "user"
                      ? "max-w-[85%] bg-primary text-primary-foreground"
                      // Full width for assistant so markdown tables don't overflow
                      : "flex-1 bg-muted/50 text-foreground overflow-hidden"
                  )}>
                    {msg.role === "assistant"
                      ? <MarkdownMessage content={msg.content} />
                      : <span className="whitespace-pre-wrap">{msg.content}</span>
                    }
                  </div>
                  {msg.role === "user" && (
                    <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5">
                      <User className="w-3.5 h-3.5 text-muted-foreground" />
                    </div>
                  )}
                </div>
              ))}

              {/* ── Inline STEPS card (replaces typing dots while working) ── */}
              {isLoading && (
                <div className="flex gap-2 justify-start">
                  <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-3.5 h-3.5 text-primary" />
                  </div>
                  {currentSteps.length === 0 ? (
                    /* Dots before first phase event arrives */
                    <div className="bg-muted/50 rounded-xl px-3 py-2">
                      <div className="flex items-center gap-1 py-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce [animation-delay:0ms]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce [animation-delay:150ms]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce [animation-delay:300ms]" />
                      </div>
                    </div>
                  ) : (
                    <StepsCard steps={currentSteps} />
                  )}
                </div>
              )}
            </>
          )}
          <div ref={bottomRef} />
        </div>
      )}

      {/* Workflow option cards — shown after architect generates options */}
      {latestOptions.length > 0 && !isLoading && view === "chat" && (
        <div className="px-3 pt-2 pb-1 border-t border-border/50 shrink-0 max-h-72 overflow-y-auto">
          <WorkflowOptionCards
            options={latestOptions}
            onSelect={(wf) => onWorkflowGenerated?.(wf)}
          />
        </div>
      )}

      {/* Run button */}
      {workflowReady && view === "chat" && (
        <div className="px-3 pb-1 shrink-0">
          <button
            onClick={onRunWorkflow}
            className="w-full flex items-center justify-center gap-2 py-1.5 rounded-lg bg-emerald-500 text-white text-xs font-medium hover:bg-emerald-600 transition-colors"
          >
            <Play className="w-3.5 h-3.5" /> Run Workflow Test
          </button>
        </div>
      )}

      {/* Input */}
      <div className="px-2 pb-2 pt-1 flex items-end gap-1.5 shrink-0 border-t border-border">
        <input ref={fileRef} type="file" accept=".md,.txt" className="hidden" onChange={handleScopeUpload} />
        <button
          onClick={() => fileRef.current?.click()}
          title="Upload scope.md"
          className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground shrink-0"
        >
          <Upload className="w-4 h-4" />
        </button>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(input); }
          }}
          placeholder="Describe your project..."
          rows={1}
          className="flex-1 resize-none rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm outline-none focus:ring-2 focus:ring-primary/30 transition-all min-h-[34px] max-h-[100px]"
        />
        <button
          onClick={() => sendMessage(input)}
          disabled={!input.trim() || isLoading}
          className="p-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 transition-colors shrink-0"
        >
          {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
