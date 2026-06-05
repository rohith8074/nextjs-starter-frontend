/**
 * Trace API Service
 * Includes TypeScript interfaces and fetch logic for the Lyzr Trace endpoints.
 * Operates strictly with live data and throws errors on failure.
 */

export interface DailyMetric {
  date: string;
  total_traces: number;
  success_count: number;
  error_count: number;
  total_tokens: number;
  input_tokens?: number;
  output_tokens?: number;
  avg_latency_ms: number;
  p95_latency_ms?: number;
  credits_consumed: number;
}

export interface DashboardMetrics {
  total_traces: number;
  success_rate: number;
  avg_latency_ms: number;
  total_tokens: number;
  active_agents: number;
  daily_metrics: DailyMetric[];
}

export interface Trace {
  id: string;
  agent_id: string;
  session_id: string;
  status: "success" | "error" | "running";
  start_time: string;
  end_time: string;
  duration_ms: number;
  total_tokens: number;
  cost?: number;          // action_cost / 100  (matches Lyzr Studio display)
  user_id?: string;
}

export interface TracePaginatedResponse {
  data: Trace[];
  total: number;
  page: number;
  size: number;
}

export interface GanttSpan {
  id: string;
  name: string;
  type: "llm" | "tool" | "chain" | "agent";
  start_time: string;
  end_time: string;
  parent_id: string | null;
  status: "success" | "error";
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata?: Record<string, any>;
}

export interface GanttChartData {
  trace_id: string;
  spans: GanttSpan[];
  input?: string;
  output?: string;
}

export interface TraceSummary {
  trace_id: string;
  status: string;
  agent_name: string;
  duration_ms: number;
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  credits: number;
  model: string;
  input?: string;
  output?: string;
}

export interface TraceFilters {
  start_time?: string;
  end_time?: string;
  agent_id?: string;
  session_id?: string;
}

export interface AgentEntry {
  name: string;
  agentId: string;
  index: number;
}

export interface AgentProfile {
  name: string;
  agentId: string;
}

const BASE_URL = process.env.NEXT_PUBLIC_LYZR_API_URL || "/api";
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

function getAuthHeaders(): Record<string, string> {
  return { "accept": "application/json" };
}

async function throwApiError(res: Response): Promise<never> {
  let message = `${res.status} ${res.statusText}`;
  try {
    const body = await res.json();
    const detail = body.error || body.detail || body.message;
    if (detail) message = detail;
  } catch {}
  throw new Error(message);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getCacheKey(endpoint: string, params: Record<string, any>) {
  return `lyzr_cache_${endpoint}_${JSON.stringify(params)}`;
}

function getCachedData<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  const cached = localStorage.getItem(key);
  if (!cached) return null;
  try {
    const parsed = JSON.parse(cached);
    if (Date.now() - parsed.timestamp > CACHE_TTL) {
      localStorage.removeItem(key);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function setCachedData(key: string, data: any) {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify({ timestamp: Date.now(), data }));
}

// Lyzr API timestamps have no "Z" suffix — ensure they're treated as UTC
function toUtc(ts: string | null | undefined): string {
  if (!ts) return "";
  return ts.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(ts) ? ts : ts + "Z";
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeTrace(t: any): Trace {
  // trace_duration is in SECONDS; convert to ms
  const durationMs = t.trace_duration != null
    ? Math.round(t.trace_duration * 1000)
    : (t.total_duration_ms ?? t.duration_ms ?? t.durationMs ?? 0);

  // API doesn't return per-trace status in the list — derive from error indicators
  const hasError = t.has_error ?? t.hasError ?? t.error ?? false;
  const rawStatus = (t.status ?? t.state ?? "").toLowerCase();
  let status: Trace["status"] = "success";
  if (hasError || rawStatus === "error" || rawStatus === "failed" || rawStatus === "failure") {
    status = "error";
  } else if (rawStatus === "running" || rawStatus === "in_progress") {
    status = "running";
  }

  // action_cost is raw × 100 from Lyzr API — divide to match Studio display
  const rawCost = t.action_cost ?? t.total_cost ?? t.cost ?? null;
  const cost    = rawCost != null ? Math.round(rawCost) / 100 : undefined;

  return {
    id:           t.trace_id    ?? t.id      ?? t._id   ?? "",
    // API returns agent name in `name` field; `agent_id` is often null in list response
    agent_id:     t.name ?? t.agent_id ?? t.agentId ?? "",
    session_id:   t.session_id  ?? t.sessionId ?? "",
    status,
    start_time:   toUtc(t.trace_start_time ?? t.start_time ?? t.startTime ?? t.created_at),
    end_time:     toUtc(t.trace_end_time   ?? t.end_time   ?? t.endTime  ?? t.finished_at),
    duration_ms:  durationMs,
    total_tokens: ((t.llm_input_tokens ?? 0) + (t.llm_output_tokens ?? 0)) || (t.total_tokens ?? t.totalTokens ?? 0),
    cost,
    user_id:      t.user_id ?? t.userId,
  };
}

// --- API Functions ---
export async function getTraceDashboard(filters?: TraceFilters, agentIndex = 0): Promise<DashboardMetrics> {
  const cacheKey = getCacheKey("dashboard", { ...filters, agentIndex });
  const cached = getCachedData<DashboardMetrics>(cacheKey);
  if (cached) return cached;

  const url = new URL(`${BASE_URL}/traces/dashboard`, window.location.origin);
  if (filters?.start_time) url.searchParams.append("start_time", filters.start_time);
  if (filters?.end_time) url.searchParams.append("end_time", filters.end_time);
  if (filters?.agent_id) url.searchParams.append("agent_id", filters.agent_id);
  url.searchParams.append("agent_index", agentIndex.toString());

  const res = await fetch(url.toString(), { headers: getAuthHeaders() });
  if (!res.ok) await throwApiError(res);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw: any = await res.json();

  // Lyzr returns avg_error_rate (0–1), not success_rate
  const errorRate = raw.avg_error_rate ?? raw.error_rate ?? 0;
  const totalTok  = raw.total_tokens ?? ((raw.total_input_tokens ?? 0) + (raw.total_output_tokens ?? 0));

  // Map daily_metrics array for the bar chart
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const daily: DailyMetric[] = (raw.daily_metrics ?? []).map((d: any) => ({
    date:             d.date              ?? "",
    total_traces:     d.total_traces      ?? 0,
    success_count:    d.success_count     ?? 0,
    error_count:      d.error_count       ?? 0,
    total_tokens:     d.total_tokens      ?? ((d.total_input_tokens ?? 0) + (d.total_output_tokens ?? 0)),
    input_tokens:     d.total_input_tokens  ?? d.input_tokens  ?? undefined,
    output_tokens:    d.total_output_tokens ?? d.output_tokens ?? undefined,
    avg_latency_ms:   d.avg_latency_ms    ?? 0,
    p95_latency_ms:   d.p95_latency_ms    ?? d.p95_latency     ?? undefined,
    credits_consumed: (d.credits_consumed ?? 0) / 100,
  }));

  const normalized: DashboardMetrics = {
    total_traces:   raw.total_traces   ?? 0,
    success_rate:   (1 - errorRate) * 100,
    avg_latency_ms: raw.avg_latency_ms ?? 0,
    total_tokens:   totalTok,
    active_agents:  raw.active_agents  ?? raw.activeAgents ?? 0,
    daily_metrics:  daily,
  };

  setCachedData(cacheKey, normalized);
  return normalized;
}

export async function getTraces(filters?: TraceFilters, page = 1, size = 10, agentIndex = 0): Promise<TracePaginatedResponse> {
  const cacheKey = getCacheKey("traces", { ...filters, page, size, agentIndex });
  const cached = getCachedData<TracePaginatedResponse>(cacheKey);
  if (cached) return cached;

  const url = new URL(`${BASE_URL}/traces`, window.location.origin);
  if (filters?.start_time) url.searchParams.append("start_time", filters.start_time);
  if (filters?.end_time) url.searchParams.append("end_time", filters.end_time);
  if (filters?.agent_id) url.searchParams.append("agent_id", filters.agent_id);
  url.searchParams.append("page", page.toString());
  url.searchParams.append("size", size.toString());
  url.searchParams.append("agent_index", agentIndex.toString());

  const res = await fetch(url.toString(), { headers: getAuthHeaders() });
  if (!res.ok) await throwApiError(res);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw: any = await res.json();

  // Normalise: Lyzr API may return { data/traces/items: [...] } or a bare array
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rawList: any[] = raw.data ?? raw.traces ?? raw.items ?? (Array.isArray(raw) ? raw : []);

  const normalized: TracePaginatedResponse = {
    // Map whatever field names the API uses to the Trace interface
    data: rawList.map(normalizeTrace),
    total: raw.total ?? raw.count ?? rawList.length,
    page:  raw.page  ?? page,
    size:  raw.size  ?? size,
  };

  setCachedData(cacheKey, normalized);
  return normalized;
}

export async function getTraceGantt(traceId: string, agentIndex = 0): Promise<GanttChartData> {
  const cacheKey = getCacheKey(`gantt_${traceId}`, { agentIndex });
  const cached = getCachedData<GanttChartData>(cacheKey);
  if (cached) return cached;

  const res = await fetch(`${BASE_URL}/traces/${traceId}/gantt?agent_index=${agentIndex}`, { headers: getAuthHeaders() });
  if (!res.ok) await throwApiError(res);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw: any = await res.json();

  // ── Helpers ────────────────────────────────────────────────────────────────

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function extractText(val: any): string | undefined {
    if (!val) return undefined;
    if (typeof val === "string") return val;
    return val.content ?? val.text ?? val.message ?? JSON.stringify(val);
  }

  // Map Lyzr span_name to our type enum
  function spanType(name: string): GanttSpan["type"] {
    const n = (name ?? "").toLowerCase();
    if (n.includes("llm") || n === "generation" || n === "generate" || n === "inference") return "llm";
    if (n.includes("tool") || n === "memory" || n === "srs") return "tool";
    if (n === "chain" || n.includes("pipeline")) return "chain";
    return "agent";
  }

  // Lyzr returns a span_tree: a nested object where each node has `children`.
  // Flatten it into a plain array, injecting _parentId as we recurse.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function flattenTree(node: any, parentId: string | null = null): any[] {
    const flat = [{ ...node, _parentId: parentId }];
    for (const child of node.children ?? []) {
      flat.push(...flattenTree(child, node.span_id ?? node.id ?? ""));
    }
    return flat;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function buildSpan(s: any): GanttSpan {
    // startTime is a Unix ms timestamp; duration is ms float
    const startMs  = s.startTime  ?? s.start_time_ms ?? 0;
    const durMs    = s.duration   ?? s.duration_ms   ?? 0;
    const startISO = startMs ? new Date(startMs).toISOString()          : (s.start_time ?? new Date().toISOString());
    const endISO   = startMs ? new Date(startMs + durMs).toISOString()  : (s.end_time   ?? startISO);
    const name     = s.span_name  ?? s.name ?? s.operation ?? "Span";
    const hasErr   = s.hasError   ?? s.has_error ?? false;
    const tagStatus = s.tags?.status ?? s.status ?? s.state ?? "";

    // Lyzr stores token counts in span tags under various field names
    const inTok  = s.tags?.llm_input_tokens  ?? s.tags?.input_tokens  ?? s.tags?.prompt_tokens     ?? 0;
    const outTok = s.tags?.llm_output_tokens ?? s.tags?.output_tokens ?? s.tags?.completion_tokens ?? 0;
    const tokenTotal = (inTok + outTok) || s.tags?.tokens || s.tags?.token_count || 0;

    return {
      id:         s.span_id     ?? s.id     ?? "",
      name,
      type:       spanType(name),
      start_time: startISO,
      end_time:   endISO,
      parent_id:  s._parentId   ?? s.parent_id  ?? s.parentId ?? null,
      status:     hasErr ? "error" : (tagStatus === "error" ? "error" : "success"),
      metadata:   { ...s.tags, duration_ms: durMs, ...(tokenTotal > 0 ? { tokens: tokenTotal } : {}) },
    };
  }

  // Detect structure: Lyzr uses span_tree (nested), others use flat arrays
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let rawSpans: any[];
  if (raw.span_tree && typeof raw.span_tree === "object") {
    rawSpans = flattenTree(raw.span_tree);
  } else if (Array.isArray(raw)) {
    rawSpans = raw;
  } else {
    const KEYS = ["spans","steps","events","trace_spans","nodes","children","activities"];
    rawSpans = [];
    for (const k of KEYS) {
      if (Array.isArray(raw[k]) && raw[k].length > 0) { rawSpans = raw[k]; break; }
    }
    if (!rawSpans.length) {
      for (const v of Object.values(raw)) {
        if (Array.isArray(v) && (v as unknown[]).length > 0) { rawSpans = v as typeof rawSpans; break; }
      }
    }
  }

  // Extract input/output from root span tags (Lyzr stores them there)
  const rootTags = raw.span_tree?.tags ?? {};
  const normalized: GanttChartData = {
    trace_id: raw.trace_id ?? raw.id ?? traceId,
    spans:    rawSpans.map(buildSpan),
    input:    extractText(rootTags.input  ?? raw.input  ?? raw.user_input),
    output:   extractText(rootTags.output ?? raw.output ?? raw.agent_output),
  };

  setCachedData(cacheKey, normalized);
  return normalized;
}

export async function getTraceSummary(traceId: string, agentIndex = 0): Promise<TraceSummary> {
  const cacheKey = getCacheKey(`summary_${traceId}`, { agentIndex });
  const cached = getCachedData<TraceSummary>(cacheKey);
  if (cached) return cached;

  const res = await fetch(`${BASE_URL}/traces/${traceId}/summary?agent_index=${agentIndex}`, { headers: getAuthHeaders() });
  if (!res.ok) await throwApiError(res);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw: any = await res.json();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function toText(val: any): string | undefined {
    if (!val) return undefined;
    if (typeof val === "string") return val;
    return val.content ?? val.text ?? val.message ?? JSON.stringify(val);
  }

  // Lyzr summary uses total_ prefix on token / cost / duration fields
  const inTok  = raw.total_input_tokens  ?? raw.input_tokens   ?? raw.inputTokens   ?? raw.prompt_tokens     ?? 0;
  const outTok = raw.total_output_tokens ?? raw.output_tokens  ?? raw.outputTokens  ?? raw.completion_tokens ?? 0;

  const normalized: TraceSummary = {
    trace_id:      raw.trace_id       ?? raw.id          ?? traceId,
    // Lyzr summary has no top-level status; default to "complete" on successful fetch
    status:        raw.status         ?? raw.state        ?? "complete",
    agent_name:    raw.agent_name     ?? raw.agentName   ?? raw.name           ?? "",
    duration_ms:   raw.total_duration_ms ?? raw.duration_ms ?? raw.durationMs  ??
                   (raw.duration_seconds ? raw.duration_seconds * 1000 : 0),
    input_tokens:  inTok,
    output_tokens: outTok,
    total_tokens:  raw.total_tokens   ?? raw.totalTokens ?? (inTok + outTok),
    // Lyzr API returns total_cost in 1/100 credit units; divide to match Studio display
    credits:       (raw.total_cost ?? raw.credits ?? raw.cost ?? raw.credit ?? 0) / 100,
    model:         raw.llm_model      ?? raw.model       ?? raw.model_name     ?? "",
    input:         toText(raw.input   ?? raw.user_input  ?? raw.query),
    output:        toText(raw.output  ?? raw.agent_output ?? raw.response),
  };

  setCachedData(cacheKey, normalized);
  return normalized;
}
