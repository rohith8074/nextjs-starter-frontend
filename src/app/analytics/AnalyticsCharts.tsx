/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import React, { useMemo, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ScatterChart, Scatter, ZAxis, Cell, PieChart, Pie, LineChart, Line, Legend,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Target, Zap, TrendingUp, BarChart2, ShieldCheck,
  ArrowRight, Search,
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface Props {
  accounts: any[];
  signals: any[];
  contacts: any[];
  engagements: any[];
  intelligence: any[];
  signalHistory: any[];
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#f97316'];

const SEGMENT_COLORS: Record<string, string> = {
  Enterprise: '#0ea5e9',
  'Mid-Market': '#f59e0b',
  Strategic: '#10b981',
};

const SIGNAL_COLORS: Record<string, string> = {
  intent_surge: '#6366f1',
  hiring_signal: '#10b981',
  tech_stack_change: '#8b5cf6',
  funding_event: '#f59e0b',
  exec_move: '#f97316',
  competitive_displacement: '#ef4444',
};

const ENGAGEMENT_ICONS: Record<string, string> = {
  email: '✉',
  call: '📞',
  video_call: '🎥',
  demo: '🖥',
  proposal_sent: '📄',
  meeting: '🤝',
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function relDate(isoStr: string): string {
  const now = Date.now();
  const then = new Date(isoStr).getTime();
  const diffMs = now - then;
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'today';
  if (diffDays < 7) return `${diffDays}d ago`;
  const weeks = Math.floor(diffDays / 7);
  return `${weeks}w ago`;
}

function icpBadgeClass(score: number): string {
  if (score >= 85) return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200';
  if (score >= 70) return 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200';
  return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
}

function strengthDots(strength: number): string {
  const filled = Math.round(strength / 2);
  return '●'.repeat(filled) + '○'.repeat(5 - filled);
}

function formatWinLoss(history: string | undefined): string {
  if (!history) return '—';
  const lower = history.toLowerCase();
  if (lower.includes('won') || lower.includes('win')) return 'Won';
  if (lower.includes('lost') || lower.includes('loss')) return 'Lost';
  if (lower.includes('active') || lower.includes('pipeline')) return 'Active';
  return history;
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------
type KpiKey = 'highFit' | 'tam' | 'winRate' | 'signals' | 'inMarket' | 'coverage';

export default function AnalyticsCharts({
  accounts = [],
  signals = [],
  contacts = [],
  engagements = [],
  intelligence = [],
  signalHistory = [],
}: Props) {

  const [activeKpi, setActiveKpi] = useState<KpiKey | null>(null);

  const toggleKpi = (key: KpiKey) => setActiveKpi(prev => prev === key ? null : key);

  // ── Header KPIs ──────────────────────────────────────────────────────────
  const kpis = useMemo(() => {
    const highFit = accounts.filter((a) => (a.icp_score ?? 0) >= 80).length;

    const totalTam = accounts.reduce((sum, a) => sum + (a.tam_size_bn ?? 0), 0);

    const allOutcomes = accounts.flatMap((a) =>
      Array.isArray(a.win_loss_detail) ? a.win_loss_detail : [a.win_loss_detail].filter(Boolean)
    );
    const won = allOutcomes.filter((o: any) => o?.outcome?.toLowerCase() === 'won').length;
    const lost = allOutcomes.filter((o: any) => o?.outcome?.toLowerCase() === 'lost').length;
    const winRate = won + lost > 0 ? Math.round((won / (won + lost)) * 100) : 0;

    const activeSignals = signals.length;

    const inMarket = accounts.filter((a) => (a.in_market_score ?? 0) >= 75).length;

    const avgCoverage =
      intelligence.length > 0
        ? Math.round(
            intelligence.reduce((s, i) => s + (i.buying_committee_coverage ?? 0), 0) /
              intelligence.length
          )
        : 0;

    return { highFit, totalTam, winRate, activeSignals, inMarket, avgCoverage };
  }, [accounts, signals, intelligence]);

  // ── Section 01 derived data ───────────────────────────────────────────────
  const scatterData = useMemo(
    () =>
      accounts.map((a) => ({
        x: a.icp_score ?? 0,
        y: a.in_market_score ?? 0,
        name: a.name,
        segment: a.segment ?? 'Enterprise',
      })),
    [accounts]
  );

  const industryBarData = useMemo(() => {
    const map: Record<string, { total: number; count: number }> = {};
    accounts.forEach((a) => {
      const ind = a.industry ?? 'Unknown';
      if (!map[ind]) map[ind] = { total: 0, count: 0 };
      map[ind].total += a.icp_score ?? 0;
      map[ind].count += 1;
    });
    return Object.entries(map)
      .map(([industry, { total, count }]) => ({
        industry: industry.length > 16 ? industry.slice(0, 14) + '…' : industry,
        avg: Math.round(total / count),
      }))
      .sort((a, b) => b.avg - a.avg);
  }, [accounts]);

  const top10Accounts = useMemo(
    () => [...accounts].sort((a, b) => (b.icp_score ?? 0) - (a.icp_score ?? 0)).slice(0, 10),
    [accounts]
  );

  const winLossData = useMemo(() => {
    const counts: Record<string, number> = { Won: 0, Lost: 0, Active: 0, 'No Decision': 0 };
    accounts.forEach((a) => {
      const details = Array.isArray(a.win_loss_detail)
        ? a.win_loss_detail
        : [a.win_loss_detail].filter(Boolean);
      details.forEach((d: any) => {
        const o = (d?.outcome ?? '').toLowerCase();
        if (o === 'won') counts['Won']++;
        else if (o === 'lost') counts['Lost']++;
        else if (o === 'active') counts['Active']++;
        else counts['No Decision']++;
      });
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [accounts]);

  // ── Section 02 derived data ───────────────────────────────────────────────
  const signalTypeData = useMemo(() => {
    const counts: Record<string, number> = {};
    signals.forEach((s) => {
      counts[s.signal_type] = (counts[s.signal_type] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count);
  }, [signals]);

  const top5AccountIds = useMemo(() => {
    return [...accounts]
      .sort((a, b) => (b.in_market_score ?? 0) - (a.in_market_score ?? 0))
      .slice(0, 5)
      .map((a) => a._id?.toString() ?? a._id);
  }, [accounts]);

  const top5AccountNames = useMemo(() => {
    const nameMap: Record<string, string> = {};
    accounts.forEach((a) => {
      nameMap[a._id?.toString() ?? a._id] = a.name;
    });
    return nameMap;
  }, [accounts]);

  const lineChartData = useMemo(() => {
    const filtered = signalHistory.filter((h) =>
      top5AccountIds.includes(h.account_id?.toString() ?? h.account_id)
    );
    const byWeek: Record<string, any> = {};
    filtered.forEach((h) => {
      const week = h.week_start?.slice(0, 10) ?? '';
      if (!byWeek[week]) byWeek[week] = { week };
      const accId = h.account_id?.toString() ?? h.account_id;
      byWeek[week][top5AccountNames[accId] ?? accId] = h.in_market_score ?? 0;
    });
    return Object.values(byWeek).sort((a, b) => a.week.localeCompare(b.week));
  }, [signalHistory, top5AccountIds, top5AccountNames]);

  const recentSignals = useMemo(
    () =>
      [...signals]
        .sort((a, b) => new Date(b.detected_at).getTime() - new Date(a.detected_at).getTime())
        .slice(0, 10),
    [signals]
  );

  // ── Section 03 derived data ───────────────────────────────────────────────
  const buyingRoleData = useMemo(() => {
    const counts: Record<string, number> = {};
    contacts.forEach((c) => {
      const role = c.buying_role ?? 'Unknown';
      counts[role] = (counts[role] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [contacts]);

  const committeeCoverageData = useMemo(
    () =>
      [...intelligence]
        .sort((a, b) => (b.buying_committee_coverage ?? 0) - (a.buying_committee_coverage ?? 0))
        .slice(0, 10)
        .map((i) => ({
          name:
            (i.account_name ?? '').length > 16
              ? (i.account_name ?? '').slice(0, 14) + '…'
              : (i.account_name ?? ''),
          coverage: i.buying_committee_coverage ?? 0,
        })),
    [intelligence]
  );

  const recentEngagements = useMemo(
    () =>
      [...engagements]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 10),
    [engagements]
  );

  // line chart account color map
  const accountLineColors = useMemo(() => {
    const names = top5AccountIds.map((id) => top5AccountNames[id] ?? id);
    const map: Record<string, string> = {};
    names.forEach((n, i) => {
      map[n] = COLORS[i % COLORS.length];
    });
    return map;
  }, [top5AccountIds, top5AccountNames]);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-10 pb-20">

      {/* ── Header KPIs ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <KpiCard icon={<Target className="h-5 w-5 text-blue-500" />}    label="High-fit Accounts"   value={kpis.highFit.toString()}              sub="ICP score ≥ 80"        isActive={activeKpi === 'highFit'}  onClick={() => toggleKpi('highFit')} />
        <KpiCard icon={<BarChart2 className="h-5 w-5 text-emerald-500" />} label="Total TAM"        value={`$${kpis.totalTam.toFixed(1)}B`}     sub="Addressable market"    isActive={activeKpi === 'tam'}      onClick={() => toggleKpi('tam')} />
        <KpiCard icon={<TrendingUp className="h-5 w-5 text-amber-500" />}  label="Win Rate"         value={`${kpis.winRate}%`}                  sub="Won / (Won + Lost)"    isActive={activeKpi === 'winRate'}  onClick={() => toggleKpi('winRate')} />
        <KpiCard icon={<Zap className="h-5 w-5 text-indigo-500" />}       label="Active Signals"   value={kpis.activeSignals.toString()}        sub="All signal types"      isActive={activeKpi === 'signals'}  onClick={() => toggleKpi('signals')} />
        <KpiCard icon={<Search className="h-5 w-5 text-orange-500" />}    label="In-Market Now"    value={kpis.inMarket.toString()}             sub="Score ≥ 75"            isActive={activeKpi === 'inMarket'} onClick={() => toggleKpi('inMarket')} />
        <KpiCard icon={<ShieldCheck className="h-5 w-5 text-purple-500" />} label="Committee Coverage" value={`${kpis.avgCoverage}%`}          sub="Avg across accounts"   isActive={activeKpi === 'coverage'}  onClick={() => toggleKpi('coverage')} />
      </div>

      {/* ── Main Layout ──────────────────────────────────────────────────────── */}
      <div className="w-full">
        <Tabs defaultValue="icp" className="w-full">
        <TabsList className="mb-6 grid w-full max-w-2xl grid-cols-3">
          <TabsTrigger value="icp">ICP & Market Strategy</TabsTrigger>
          <TabsTrigger value="signals">Signal Detection</TabsTrigger>
          <TabsTrigger value="intelligence">Account Intelligence</TabsTrigger>
        </TabsList>

        <TabsContent value="icp" className="mt-0 animate-in fade-in slide-in-from-bottom-2 duration-500">
          {/* ── SECTION 01 ──────────────────────────────────────────────────── */}
          <section className="flex flex-col gap-4">
            {/* Charts row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Scatter: ICP vs In-Market */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">ICP Score vs In-Market Score</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <ScatterChart margin={{ top: 10, right: 20, bottom: 30, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis
                    type="number"
                    dataKey="x"
                    name="ICP Score"
                    domain={[0, 100]}
                    label={{ value: 'ICP Score', position: 'insideBottom', offset: -10, fontSize: 11 }}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    type="number"
                    dataKey="y"
                    name="In-Market Score"
                    domain={[0, 100]}
                    label={{ value: 'In-Market', angle: -90, position: 'insideLeft', fontSize: 11 }}
                    tick={{ fontSize: 11 }}
                  />
                  <ZAxis range={[40, 40]} />
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3' }}
                    content={({ payload }) => {
                      if (!payload?.length) return null;
                      const d = payload[0].payload;
                      return (
                        <div className="rounded border bg-background p-2 text-xs shadow">
                          <p className="font-semibold">{d.name}</p>
                          <p>ICP: {d.x}</p>
                          <p>In-Market: {d.y}</p>
                          <p>Segment: {d.segment}</p>
                        </div>
                      );
                    }}
                  />
                  {Object.keys(SEGMENT_COLORS).map((seg) => (
                    <Scatter
                      key={seg}
                      name={seg}
                      data={scatterData.filter((d) => d.segment === seg)}
                      fill={SEGMENT_COLORS[seg]}
                    />
                  ))}
                  <Legend
                    payload={Object.entries(SEGMENT_COLORS).map(([seg, color]) => ({
                      value: seg,
                      type: 'circle' as const,
                      color,
                    }))}
                    wrapperStyle={{ fontSize: 11, paddingTop: '15px' }}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Horizontal bar: avg ICP by industry */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Avg ICP Score by Industry</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart
                  layout="vertical"
                  data={industryBarData}
                  margin={{ top: 5, right: 20, bottom: 5, left: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="industry" width={110} tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(v: any) => [`${v}`, 'Avg ICP']}
                    contentStyle={{ fontSize: 12 }}
                  />
                  <Bar dataKey="avg" radius={[0, 4, 4, 0]}>
                    {industryBarData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Top 10 accounts table */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Top 10 Accounts by ICP Score</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-muted-foreground text-xs">
                  <th className="text-left py-2 pr-4 font-medium">Account Name</th>
                  <th className="text-left py-2 pr-4 font-medium">Segment</th>
                  <th className="text-left py-2 pr-4 font-medium">ICP Score</th>
                  <th className="text-left py-2 pr-4 font-medium">In-Market</th>
                  <th className="text-left py-2 pr-4 font-medium">Status</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {top10Accounts.map((a) => (
                  <tr key={a._id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                    <td className="py-2 pr-4 font-medium">{a.name}</td>
                    <td className="py-2 pr-4">
                      <span
                        className="px-2 py-0.5 rounded-full text-[11px] font-medium"
                        style={{
                          background: (SEGMENT_COLORS[a.segment] ?? '#94a3b8') + '22',
                          color: SEGMENT_COLORS[a.segment] ?? '#64748b',
                        }}
                      >
                        {a.segment ?? '—'}
                      </span>
                    </td>
                    <td className="py-2 pr-4">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${icpBadgeClass(a.icp_score ?? 0)}`}>
                        {a.icp_score ?? '—'}
                      </span>
                    </td>
                    <td className="py-2 pr-4">{a.in_market_score ?? '—'}</td>
                    <td className="py-2 pr-4 text-muted-foreground text-xs">
                      {formatWinLoss(
                        Array.isArray(a.win_loss_detail)
                          ? a.win_loss_detail[0]?.outcome
                          : a.win_loss_detail?.outcome ?? a.win_loss_history
                      )}
                    </td>
                    <td className="py-2">
                      <button
                        onClick={() => {}}
                        className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-700 transition-colors"
                      >
                        View Account <ArrowRight className="h-3 w-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        {/* Win/Loss breakdown */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Win / Loss Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={160}>
              <BarChart
                layout="vertical"
                data={winLossData}
                margin={{ top: 5, right: 20, bottom: 5, left: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ fontSize: 12 }} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                  {winLossData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={
                        entry.name === 'Won'
                          ? '#10b981'
                          : entry.name === 'Lost'
                          ? '#ef4444'
                          : entry.name === 'Active'
                          ? '#0ea5e9'
                          : '#94a3b8'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </section>
      </TabsContent>

      <TabsContent value="signals" className="mt-0 animate-in fade-in slide-in-from-bottom-2 duration-500">
      {/* ── SECTION 02 ──────────────────────────────────────────────────── */}
      <section className="flex flex-col gap-4">
        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Signal type horizontal bar */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Signals by Type</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart
                  layout="vertical"
                  data={signalTypeData}
                  margin={{ top: 5, right: 20, bottom: 5, left: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                  <YAxis
                    type="category"
                    dataKey="type"
                    width={150}
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) => v.replace(/_/g, ' ')}
                  />
                  <Tooltip
                    formatter={(v: any) => [v, 'Count']}
                    labelFormatter={(l) => l.replace(/_/g, ' ')}
                    contentStyle={{ fontSize: 12 }}
                  />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                    {signalTypeData.map((entry, i) => (
                      <Cell
                        key={i}
                        fill={SIGNAL_COLORS[entry.type] ?? COLORS[i % COLORS.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Line chart: in_market_score over time for top 5 accounts */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">In-Market Score Trend (Top 5 Accounts)</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={lineChartData} margin={{ top: 10, right: 20, bottom: 20, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis
                    dataKey="week"
                    tick={{ fontSize: 10 }}
                    label={{ value: 'Week', position: 'insideBottom', offset: -10, fontSize: 11 }}
                    tickFormatter={(v) => v?.slice(5) ?? v}
                  />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  {Object.entries(accountLineColors).map(([name, color]) => (
                    <Line
                      key={name}
                      type="monotone"
                      dataKey={name}
                      stroke={color}
                      strokeWidth={2}
                      dot={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Recent signals table */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">10 Most Recent Signals</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-muted-foreground text-xs">
                  <th className="text-left py-2 pr-4 font-medium">Account</th>
                  <th className="text-left py-2 pr-4 font-medium">Signal Type</th>
                  <th className="text-left py-2 pr-4 font-medium">Source</th>
                  <th className="text-left py-2 pr-4 font-medium">Strength</th>
                  <th className="text-left py-2 pr-4 font-medium">Detected</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {recentSignals.map((s) => {
                  const sigColor = SIGNAL_COLORS[s.signal_type] ?? '#94a3b8';
                  return (
                    <tr key={s._id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                      <td className="py-2 pr-4 font-medium">{s.account_name ?? '—'}</td>
                      <td className="py-2 pr-4">
                        <span
                          className="px-2 py-0.5 rounded-full text-[11px] font-medium"
                          style={{ background: sigColor + '22', color: sigColor }}
                        >
                          {(s.signal_type ?? '').replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-2 pr-4 text-muted-foreground text-xs">{s.source ?? '—'}</td>
                      <td className="py-2 pr-4 font-mono text-xs tracking-widest" style={{ color: sigColor }}>
                        {strengthDots(s.strength ?? 0)}
                      </td>
                      <td className="py-2 pr-4 text-muted-foreground text-xs">
                        {s.detected_at ? relDate(s.detected_at) : '—'}
                      </td>
                      <td className="py-2">
                        <button
                          onClick={() => {}}
                          className="flex items-center gap-1 text-xs text-indigo-500 hover:text-indigo-700 transition-colors"
                        >
                          Investigate <ArrowRight className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </section>
      </TabsContent>

      <TabsContent value="intelligence" className="mt-0 animate-in fade-in slide-in-from-bottom-2 duration-500">
      {/* ── SECTION 03 ──────────────────────────────────────────────────── */}
      <section className="flex flex-col gap-4">
        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Pie: buying role distribution */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Buying Role Distribution</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-center">
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={buyingRoleData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label={({ name, percent }) =>
                      `${name} ${(percent * 100).toFixed(0)}%`
                    }
                    labelLine={false}
                  >
                    {buyingRoleData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v: any, name: any) => [v, name]}
                    contentStyle={{ fontSize: 12 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Horizontal bar: committee coverage */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Buying Committee Coverage (Top 10)</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart
                  layout="vertical"
                  data={committeeCoverageData}
                  margin={{ top: 5, right: 30, bottom: 5, left: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                  <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(v: any) => [`${v}%`, 'Coverage']}
                    contentStyle={{ fontSize: 12 }}
                  />
                  <Bar dataKey="coverage" radius={[0, 4, 4, 0]}>
                    {committeeCoverageData.map((entry, i) => (
                      <Cell
                        key={i}
                        fill={
                          entry.coverage >= 70
                            ? '#10b981'
                            : entry.coverage >= 40
                            ? '#f59e0b'
                            : '#ef4444'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Recent engagements table */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">10 Most Recent Engagements</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-muted-foreground text-xs">
                  <th className="text-left py-2 pr-4 font-medium">Account</th>
                  <th className="text-left py-2 pr-4 font-medium">Contact</th>
                  <th className="text-left py-2 pr-4 font-medium">Type</th>
                  <th className="text-left py-2 pr-4 font-medium">Date</th>
                  <th className="text-left py-2 pr-4 font-medium">Outcome</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {recentEngagements.map((e) => {
                  const outcome = (e.outcome ?? '').toLowerCase();
                  const outcomeBg =
                    outcome === 'positive' || outcome === 'won'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200'
                      : outcome === 'negative' || outcome === 'lost'
                      ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                      : 'bg-muted text-muted-foreground';
                  return (
                    <tr key={e._id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                      <td className="py-2 pr-4 font-medium">{e.account_name ?? '—'}</td>
                      <td className="py-2 pr-4 text-muted-foreground text-xs">{e.contact_name ?? '—'}</td>
                      <td className="py-2 pr-4 text-xs">
                        <span className="flex items-center gap-1">
                          <span>{ENGAGEMENT_ICONS[e.type] ?? '📋'}</span>
                          <span>{(e.type ?? '').replace(/_/g, ' ')}</span>
                        </span>
                      </td>
                      <td className="py-2 pr-4 text-muted-foreground text-xs">
                        {e.date ? relDate(e.date) : '—'}
                      </td>
                      <td className="py-2 pr-4">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium capitalize ${outcomeBg}`}>
                          {e.outcome ?? '—'}
                        </span>
                      </td>
                      <td className="py-2">
                        <button
                          onClick={() => {}}
                          className="flex items-center gap-1 text-xs text-purple-500 hover:text-purple-700 transition-colors"
                        >
                          View Intel <ArrowRight className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </section>
      </TabsContent>
      </Tabs>
      </div>

      {/* ── Sliding Drawer Overlay ───────────────────────────────────────────── */}
      {activeKpi && (
        <>
          <div 
            className="fixed inset-0 z-40"
            onClick={() => setActiveKpi(null)}
          />
          <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[500px] lg:w-[600px] bg-background shadow-2xl border-l flex flex-col animate-in slide-in-from-right-full duration-300">
            <KpiDetailPanel
              kpiKey={activeKpi}
              accounts={accounts}
              signals={signals}
              intelligence={intelligence}
              onClose={() => setActiveKpi(null)}
            />
          </div>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sub-component: KPI Card
// ---------------------------------------------------------------------------
function KpiCard({
  icon, label, value, sub, isActive = false, onClick,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  isActive?: boolean;
  onClick?: () => void;
}) {
  return (
    <Card
      onClick={onClick}
      className={`cursor-pointer transition-all duration-150 ${isActive ? 'ring-2 ring-primary border-primary' : 'hover:border-primary/40'}`}
    >
      <CardContent className="pt-5 pb-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1">
            <p className="text-xs text-muted-foreground font-medium">{label}</p>
            <p className="text-2xl font-bold tracking-tight">{value}</p>
            <p className="text-[11px] text-muted-foreground">{sub}</p>
          </div>
          <div className="mt-0.5 shrink-0">{icon}</div>
        </div>
        {isActive && <div className="mt-2 text-[10px] text-primary font-semibold">▼ showing data</div>}
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Sub-component: KPI Detail Panel
// ---------------------------------------------------------------------------
function strengthDots2(n: number) {
  const f = Math.round(n / 2);
  return '●'.repeat(f) + '○'.repeat(5 - f);
}

function relDate2(iso: string) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (d === 0) return 'today';
  if (d < 7)  return `${d}d ago`;
  return `${Math.floor(d / 7)}w ago`;
}

function PanelTable({ cols, rows }: { cols: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-[11px] text-muted-foreground">
            {cols.map(c => <th key={c} className="text-left py-2 pr-4 font-medium whitespace-nowrap">{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
              {row.map((cell, j) => (
                <td key={j} className="py-2 pr-4 whitespace-nowrap">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function IcpBadge({ score }: { score: number }) {
  const cls = score >= 85 ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200'
    : score >= 70 ? 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200'
    : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
  return <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${cls}`}>{score}</span>;
}

function Cta({ label, color = 'text-blue-500 hover:text-blue-700' }: { label: string; color?: string }) {
  return (
    <button onClick={() => {}} className={`flex items-center gap-1 text-xs font-medium transition-colors ${color}`}>
      {label} <ArrowRight className="h-3 w-3" />
    </button>
  );
}

function KpiDetailPanel({
  kpiKey, accounts, signals, intelligence, onClose,
}: {
  kpiKey: KpiKey;
  accounts: any[];
  signals: any[];
  intelligence: any[];
  onClose: () => void;
}) {
  const TITLES: Record<KpiKey, string> = {
    highFit:  'High-fit Accounts — ICP score ≥ 80',
    tam:      'TAM Breakdown by Industry',
    winRate:  'Win / Loss Analysis',
    signals:  'Active Signals — by Strength',
    inMarket: 'In-Market Accounts — score ≥ 75',
    coverage: 'Buying Committee Coverage',
  };

  // ── highFit ──────────────────────────────────────────────────────────────
  const highFitRows = useMemo(() => (
    [...accounts]
      .filter(a => (a.icp_score ?? 0) >= 80)
      .sort((a, b) => (b.icp_score ?? 0) - (a.icp_score ?? 0))
      .map(a => [
        <span key="n" className="font-medium">{a.name}</span>,
        <span key="s" className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-muted text-muted-foreground">{a.segment ?? '—'}</span>,
        <IcpBadge key="i" score={a.icp_score ?? 0} />,
        <span key="m">{a.in_market_score ?? '—'}</span>,
        <span key="wl" className="text-xs text-muted-foreground">{(a.win_loss_detail?.outcome ?? a.win_loss_history ?? '—')}</span>,
        <Cta key="cta" label="View Account" />,
      ])
  ), [accounts]);

  // ── tam ──────────────────────────────────────────────────────────────────
  const tamRows = useMemo(() => {
    const map: Record<string, { tam: number; count: number; icpSum: number }> = {};
    accounts.forEach(a => {
      const ind = a.industry ?? 'Unknown';
      if (!map[ind]) map[ind] = { tam: 0, count: 0, icpSum: 0 };
      map[ind].tam    += a.tam_size_bn ?? 0;
      map[ind].count  += 1;
      map[ind].icpSum += a.icp_score ?? 0;
    });
    return Object.entries(map)
      .sort(([, a], [, b]) => b.tam - a.tam)
      .map(([ind, d]) => [
        <span key="i" className="font-medium">{ind}</span>,
        <span key="t">${d.tam.toFixed(1)}B</span>,
        <span key="c">{d.count}</span>,
        <IcpBadge key="a" score={Math.round(d.icpSum / d.count)} />,
        <Cta key="cta" label="Explore" color="text-emerald-600 hover:text-emerald-800" />,
      ]);
  }, [accounts]);

  // ── winRate ───────────────────────────────────────────────────────────────
  const winRows = useMemo(() => (
    [...accounts]
      .filter(a => a.win_loss_detail?.outcome)
      .sort((a, b) => {
        const order: Record<string, number> = { Won: 0, Lost: 1, Open: 2, Stalled: 3 };
        return (order[a.win_loss_detail?.outcome] ?? 9) - (order[b.win_loss_detail?.outcome] ?? 9);
      })
      .map(a => {
        const d = a.win_loss_detail ?? {};
        const outcomeColor = d.outcome === 'Won' ? 'text-emerald-600' : d.outcome === 'Lost' ? 'text-red-500' : d.outcome === 'Open' ? 'text-blue-500' : 'text-muted-foreground';
        return [
          <span key="n" className="font-medium">{a.name}</span>,
          <span key="o" className={`text-xs font-semibold ${outcomeColor}`}>{d.outcome ?? '—'}</span>,
          <span key="r" className="text-xs text-muted-foreground max-w-[160px] truncate block">{d.stage ?? d.reason ?? '—'}</span>,
          <span key="v" className="text-xs font-mono">{d.deal_value ?? '—'}</span>,
          <Cta key="cta" label="View Deal" color="text-amber-600 hover:text-amber-800" />,
        ];
      })
  ), [accounts]);

  // ── signals ───────────────────────────────────────────────────────────────
  const signalRows = useMemo(() => (
    [...signals]
      .sort((a, b) => (b.strength ?? 0) - (a.strength ?? 0))
      .map(s => {
        const color = SIGNAL_COLORS[s.signal_type] ?? '#94a3b8';
        return [
          <span key="a" className="font-medium">{s.account_name ?? '—'}</span>,
          <span key="t" className="px-2 py-0.5 rounded-full text-[11px] font-medium" style={{ background: color + '22', color }}>{(s.signal_type ?? '').replace(/_/g, ' ')}</span>,
          <span key="src" className="text-xs text-muted-foreground">{s.source ?? '—'}</span>,
          <span key="str" className="font-mono text-xs tracking-widest" style={{ color }}>{strengthDots2(s.strength ?? 0)}</span>,
          <span key="d" className="text-xs text-muted-foreground">{s.detected_at ? relDate2(s.detected_at) : '—'}</span>,
          <Cta key="cta" label="Investigate" color="text-indigo-500 hover:text-indigo-700" />,
        ];
      })
  ), [signals]);

  // ── inMarket ──────────────────────────────────────────────────────────────
  const inMarketRows = useMemo(() => (
    [...accounts]
      .filter(a => (a.in_market_score ?? 0) >= 75)
      .sort((a, b) => (b.in_market_score ?? 0) - (a.in_market_score ?? 0))
      .map(a => {
        const latestSig = signals.find(s => s.account_id === a._id);
        const sigColor = SIGNAL_COLORS[latestSig?.signal_type ?? ''] ?? '#94a3b8';
        return [
          <span key="n" className="font-medium">{a.name}</span>,
          <span key="m" className="text-sm font-bold text-emerald-600">{a.in_market_score}</span>,
          <IcpBadge key="i" score={a.icp_score ?? 0} />,
          <span key="s" className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-muted text-muted-foreground">{a.segment ?? '—'}</span>,
          latestSig
            ? <span key="sig" className="px-2 py-0.5 rounded-full text-[11px]" style={{ background: sigColor + '22', color: sigColor }}>{(latestSig.signal_type ?? '').replace(/_/g, ' ')}</span>
            : <span key="sig" className="text-xs text-muted-foreground">—</span>,
          <Cta key="cta" label="Prioritize" color="text-orange-500 hover:text-orange-700" />,
        ];
      })
  ), [accounts, signals]);

  // ── coverage ──────────────────────────────────────────────────────────────
  const coverageRows = useMemo(() => (
    [...intelligence]
      .sort((a, b) => (b.buying_committee_coverage ?? 0) - (a.buying_committee_coverage ?? 0))
      .map(i => {
        const pct = i.buying_committee_coverage ?? 0;
        const barColor = pct >= 70 ? '#10b981' : pct >= 40 ? '#f59e0b' : '#ef4444';
        return [
          <span key="n" className="font-medium">{i.account_name ?? '—'}</span>,
          <span key="p" className="text-sm font-bold" style={{ color: barColor }}>{pct}%</span>,
          <span key="c">{i.committee_size ?? '—'}</span>,
          <span key="a" className="text-xs text-muted-foreground max-w-[200px] truncate block">{i.next_best_action ?? '—'}</span>,
          <Cta key="cta" label="View Intel" color="text-purple-500 hover:text-purple-700" />,
        ];
      })
  ), [intelligence]);

  const COLS: Record<KpiKey, string[]> = {
    highFit:  ['Account', 'Segment', 'ICP Score', 'In-Market', 'Status', ''],
    tam:      ['Industry', 'TAM', 'Accounts', 'Avg ICP', ''],
    winRate:  ['Account', 'Outcome', 'Stage / Reason', 'Deal Value', ''],
    signals:  ['Account', 'Signal Type', 'Source', 'Strength', 'Detected', ''],
    inMarket: ['Account', 'In-Market', 'ICP Score', 'Segment', 'Latest Signal', ''],
    coverage: ['Account', 'Coverage', 'Committee', 'Next Best Action', ''],
  };

  const ROWS: Record<KpiKey, React.ReactNode[][]> = {
    highFit: highFitRows, tam: tamRows, winRate: winRows,
    signals: signalRows,  inMarket: inMarketRows, coverage: coverageRows,
  };

  const [title, subtitle] = TITLES[kpiKey].split('—');

  return (
    <div className="flex flex-col h-full bg-background">
      <div className="p-6 flex items-start justify-between bg-muted/10 border-b border-border">
        <div className="flex flex-col gap-1.5">
          <h2 className="text-xl font-bold tracking-tight text-foreground">{title?.trim()}</h2>
          <p className="text-sm font-medium text-blue-600 dark:text-blue-400">{subtitle?.trim() || 'Detailed view'}</p>
        </div>
        <button onClick={onClose} className="p-2 rounded-md hover:bg-muted text-muted-foreground transition-colors">
          ✕
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-6">
        <PanelTable cols={COLS[kpiKey]} rows={ROWS[kpiKey]} />
      </div>
    </div>
  );
}
