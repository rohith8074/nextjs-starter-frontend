/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import clientPromise, { dbName } from '@/lib/mongodb';

function relDate(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const h = Math.floor(diff / 3_600_000);
  if (h < 1) return 'Just now';
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d === 1) return 'Yesterday';
  if (d < 7) return `${d} days ago`;
  return `${Math.floor(d / 7)}w ago`;
}

const SIGNAL_SEVERITY: Record<string, 'critical' | 'warning' | 'positive' | 'info'> = {
  intent_surge:             'critical',
  exec_move:                'critical',
  competitive_displacement: 'warning',
  tech_stack_change:        'warning',
  hiring_signal:            'info',
  funding_event:            'positive',
};

const SIGNAL_ACTIONS: Record<string, string> = {
  intent_surge:             'Investigate signal',
  exec_move:                'View account',
  competitive_displacement: 'Prioritize outreach',
  tech_stack_change:        'Review stack',
  hiring_signal:            'Schedule discovery',
  funding_event:            'View account',
};

// Derive sales progress from win_loss_detail.stage + engagement types
function deriveProgress(wlDetail: any, engTypes: string[]) {
  const stage = (wlDetail?.stage ?? wlDetail?.outcome ?? '').toLowerCase();
  const hasDemo     = engTypes.includes('demo')           || stage.includes('demo');
  const hasProposal = engTypes.includes('proposal_sent')  || stage.includes('proposal');
  const hasNego     = stage.includes('negot');
  return {
    discovery:   true,
    demo:        hasDemo || hasProposal || hasNego,
    proposal:    hasProposal || hasNego,
    negotiation: hasNego,
  };
}

export async function GET() {
  try {
    const client = await clientPromise;
    const db = client.db(dbName);

    const [accounts, signals, engagements, intelligence] = await Promise.all([
      db.collection('accounts').find({}).toArray(),
      db.collection('signals').find({}).sort({ detected_at: -1 }).limit(50).toArray(),
      db.collection('engagements').find({}).sort({ date: -1 }).limit(50).toArray(),
      db.collection('account_intelligence').find({}).toArray(),
    ]);

    // ── KPIs ────────────────────────────────────────────────────────────────
    const highFit       = accounts.filter(a => (a.icp_score ?? 0) >= 80).length;
    const inMarketNow   = accounts.filter(a => (a.in_market_score ?? 0) >= 75).length;
    const activeSignals = signals.length;
    const openDeals     = accounts.filter(a => {
      const o = (a.win_loss_detail?.outcome ?? a.win_loss_history ?? '').toLowerCase();
      return o.includes('open') || o.includes('active');
    }).length;

    // ── Insights: top 4 distinct-type signals ────────────────────────────────
    const seen = new Set<string>();
    const topSignals: any[] = [];
    for (const s of signals) {
      if (!seen.has(s.signal_type) && topSignals.length < 4) {
        seen.add(s.signal_type);
        topSignals.push(s);
      }
    }

    const insights = topSignals.map((s, i) => ({
      id:          `sig-${i}`,
      severity:    SIGNAL_SEVERITY[s.signal_type] ?? 'info',
      headline:    `${s.account_name ?? 'Account'}: ${(s.signal_type ?? '').replace(/_/g, ' ')} detected`,
      summary:     s.description ?? '',
      category:    s.signal_type ?? 'signal',
      actionLabel: SIGNAL_ACTIONS[s.signal_type] ?? 'Investigate',
    }));

    // ── Engagements: 3 most recent, one per account ──────────────────────────
    const usedAccounts = new Set<string>();
    const topEngagements: any[] = [];
    for (const e of engagements) {
      if (!usedAccounts.has(e.account_id) && topEngagements.length < 3) {
        usedAccounts.add(e.account_id);
        topEngagements.push(e);
      }
    }

    // Build a map of account_id → all engagement types for this account
    const engTypesByAccount: Record<string, string[]> = {};
    engagements.forEach(e => {
      if (!engTypesByAccount[e.account_id]) engTypesByAccount[e.account_id] = [];
      engTypesByAccount[e.account_id].push(e.type);
    });

    // Build account lookup for win_loss_detail
    const accountMap: Record<string, any> = {};
    accounts.forEach(a => { accountMap[a._id.toString()] = a; });

    const engagementCards = topEngagements.map((e, i) => {
      const acc = accountMap[e.account_id] ?? {};
      const engTypes = engTypesByAccount[e.account_id] ?? [];
      const progress = deriveProgress(acc.win_loss_detail, engTypes);
      return {
        id:           `eng-${i}`,
        client:       e.account_name ?? 'Unknown Account',
        type:         (e.type ?? '').toUpperCase().replace(/_/g, ' '),
        progress,
        lastActivity: relDate(e.date),
        industry:     acc.segment ?? acc.industry ?? '—',
      };
    });

    // ── Suggested actions: top 5 accounts by in_market_score ─────────────────
    const intelByAccount: Record<string, any> = {};
    intelligence.forEach(i => { intelByAccount[i.account_id] = i; });

    const top5 = [...accounts]
      .sort((a, b) => (b.in_market_score ?? 0) - (a.in_market_score ?? 0))
      .slice(0, 5);

    const suggestedActions = top5.map(a => {
      const intel = intelByAccount[a._id.toString()];
      return {
        client: a.name,
        label:  intel?.next_best_action ?? `Follow up with ${a.name}`,
        detail: intel?.sdr_brief ?? `In-market score: ${a.in_market_score}. Segment: ${a.segment}.`,
        href:   '/analytics',
      };
    });

    return NextResponse.json({
      kpis: { highFit, inMarketNow, activeSignals, openDeals },
      insights,
      engagements: engagementCards,
      suggestedActions,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
