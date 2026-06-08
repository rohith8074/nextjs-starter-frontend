/**
 * seed_prophet.js — Seeds missing data for ICP, Signal Detection & Account Intelligence
 * Run: node seed_prophet.js
 */

const { MongoClient } = require('mongodb');
require('dotenv').config({ path: '.env.local' });

// ── Date helpers (today = 2026-06-08) ──────────────────────────────────────
function daysAgo(n, hour = 10) {
  const d = new Date('2026-06-08T00:00:00Z');
  d.setDate(d.getDate() - n);
  d.setHours(hour, Math.floor(Math.random() * 60), 0, 0);
  return d.toISOString();
}
function weeksAgo(n) {
  const d = new Date('2026-06-08T00:00:00Z');
  d.setDate(d.getDate() - n * 7);
  return d.toISOString().split('T')[0];
}

// ── Account master list ────────────────────────────────────────────────────
const ACCOUNTS = [
  { id: "6a22be02550eb2a1534e5558", name: "Siemens AG",               industry: "Technology & Manufacturing", icp: 92, inMkt: 61, segment: "Enterprise",  wl: "No Decision" },
  { id: "6a22be02550eb2a1534e5559", name: "BASF SE",                  industry: "Chemicals",                  icp: 78, inMkt: 63, segment: "Enterprise",  wl: "No Decision" },
  { id: "6a22be02550eb2a1534e555a", name: "Allianz SE",               industry: "Financial Services",         icp: 82, inMkt: 88, segment: "Mid-Market",  wl: "Won - Competitive Displacement" },
  { id: "6a22be02550eb2a1534e555b", name: "ABB Ltd",                  industry: "Technology & Manufacturing", icp: 89, inMkt: 76, segment: "Strategic",   wl: "Lost - Pricing" },
  { id: "6a22be02550eb2a1534e555c", name: "Novartis AG",              industry: "Healthcare & Pharma",        icp: 74, inMkt: 91, segment: "Strategic",   wl: "Lost - Timing" },
  { id: "6a22be02550eb2a1534e555d", name: "Philips N.V.",             industry: "Healthcare & Technology",    icp: 76, inMkt: 63, segment: "Enterprise",  wl: "No Decision" },
  { id: "6a22be02550eb2a1534e555e", name: "ASML Holding",             industry: "Technology & Semiconductors",icp: 71, inMkt: 68, segment: "Enterprise",  wl: "No Decision" },
  { id: "6a22be02550eb2a1534e5557", name: "German Std Group",         industry: "Manufacturing",              icp: 87, inMkt: 80, segment: "Mid-Market",  wl: "Lost - Pricing" },
  { id: "6a22be02550eb2a1534e555f", name: "BP p.l.c.",                industry: "Energy",                     icp: 68, inMkt: 68, segment: "Enterprise",  wl: "Won - Competitive Displacement" },
  { id: "6a22be02550eb2a1534e5560", name: "HSBC Holdings",            industry: "Financial Services",         icp: 80, inMkt: 83, segment: "Mid-Market",  wl: "Active Opportunity" },
  { id: "6a22be02550eb2a1534e5561", name: "Airbus SE",                industry: "Aerospace & Manufacturing",  icp: 73, inMkt: 86, segment: "Strategic",   wl: "Active Opportunity" },
  { id: "6a22be02550eb2a1534e5562", name: "Capgemini SE",             industry: "Professional Services & IT", icp: 85, inMkt: 84, segment: "Mid-Market",  wl: "Won - Competitive Displacement" },
  { id: "6a22be02550eb2a1534e5563", name: "Microsoft Corporation",    industry: "Technology",                 icp: 88, inMkt: 83, segment: "Mid-Market",  wl: "Active Opportunity" },
  { id: "6a22be02550eb2a1534e5564", name: "Salesforce Inc",           industry: "Technology & SaaS",          icp: 91, inMkt: 82, segment: "Enterprise",  wl: "Active Opportunity" },
  { id: "6a22be02550eb2a1534e5565", name: "Workday Inc",              industry: "HR Tech & SaaS",             icp: 94, inMkt: 81, segment: "Strategic",   wl: "Active Opportunity" },
  { id: "6a22be02550eb2a1534e5566", name: "ServiceNow Inc",           industry: "IT & SaaS",                  icp: 89, inMkt: 83, segment: "Strategic",   wl: "Active Opportunity" },
  { id: "6a22be02550eb2a1534e5567", name: "Honeywell International",  industry: "Manufacturing & Technology", icp: 86, inMkt: 60, segment: "Strategic",   wl: "Active Opportunity" },
  { id: "6a22be02550eb2a1534e5568", name: "Caterpillar Inc",          industry: "Manufacturing",              icp: 79, inMkt: 63, segment: "Strategic",   wl: "No Decision" },
  { id: "6a22be02550eb2a1534e5569", name: "3M Company",               industry: "Manufacturing & Technology", icp: 77, inMkt: 84, segment: "Strategic",   wl: "Lost - Pricing" },
  { id: "6a22be02550eb2a1534e5570", name: "Telstra Corporation",      industry: "Telecommunications",         icp: 70, inMkt: 81, segment: "Mid-Market",  wl: "Lost - Pricing" },
  { id: "6a22be02550eb2a1534e5574", name: "MercadoLibre Inc",         industry: "Technology & E-commerce",   icp: 71, inMkt: 70, segment: "Mid-Market",  wl: "Lost - Timing" },
  { id: "6a22be02550eb2a1534e556a", name: "UnitedHealth Group",       industry: "Healthcare",                 icp: 72, inMkt: 99, segment: "Mid-Market",  wl: "No Decision" },
  { id: "6a22be02550eb2a1534e556b", name: "Shopify Inc",              industry: "Technology & E-commerce",   icp: 83, inMkt: 99, segment: "Strategic",   wl: "Won - Competitive Displacement" },
  { id: "6a22be02550eb2a1534e556c", name: "Tata Consultancy Services",industry: "Technology & IT Services",  icp: 84, inMkt: 87, segment: "Strategic",   wl: "No Decision" },
  { id: "6a22be02550eb2a1534e556d", name: "Infosys Limited",          industry: "Technology & IT Services",  icp: 81, inMkt: 64, segment: "Mid-Market",  wl: "Lost - Pricing" },
  { id: "6a22be02550eb2a1534e556e", name: "Toyota Motor Corporation", industry: "Automotive & Manufacturing", icp: 76, inMkt: 93, segment: "Mid-Market",  wl: "Won - Competitive Displacement" },
  { id: "6a22be02550eb2a1534e556f", name: "Samsung Electronics",      industry: "Technology & Manufacturing", icp: 69, inMkt: 82, segment: "Enterprise",  wl: "No Decision" },
  { id: "6a22be02550eb2a1534e5571", name: "Emirates Group",           industry: "Aviation & Logistics",       icp: 75, inMkt: 76, segment: "Strategic",   wl: "Won - Competitive Displacement" },
  { id: "6a22be02550eb2a1534e5572", name: "Saudi Aramco",             industry: "Energy",                     icp: 66, inMkt: 64, segment: "Mid-Market",  wl: "Lost - Timing" },
  { id: "6a22be02550eb2a1534e5573", name: "Embraer S.A.",             industry: "Aerospace & Manufacturing",  icp: 64, inMkt: 83, segment: "Strategic",   wl: "Lost - Timing" },
  { id: "6a22be02550eb2a1534e5575", name: "Celonis SE",               industry: "Technology & SaaS",          icp: 93, inMkt: 63, segment: "Enterprise",  wl: "Lost - Timing" },
  { id: "6a22be02550eb2a1534e5576", name: "Personio GmbH",            industry: "HR Tech & SaaS",             icp: 96, inMkt: 89, segment: "Strategic",   wl: "Won - Competitive Displacement" },
  { id: "6a22be02550eb2a1534e5577", name: "Factorial HR",             industry: "HR Tech & SaaS",             icp: 88, inMkt: 70, segment: "Strategic",   wl: "Active Opportunity" },
  { id: "6a22be02550eb2a1534e5578", name: "Loom Systems",             industry: "Technology & SaaS",          icp: 79, inMkt: 84, segment: "Strategic",   wl: "No Decision" },
];

// ── Signal templates per type ──────────────────────────────────────────────
const INTENT_DESCS = [
  "Bombora surge score 94/100 — 12 buying team members researching AI-powered automation",
  "6sense buying stage: DECISION — 9 decision makers actively comparing enterprise AI vendors",
  "TechTarget intent spike — 7 contacts consumed 14 pieces of AI agent content in 5 days",
  "G2 research activity: 6 contacts reviewed AI automation platforms — shortlisting phase",
  "Bombora: 'Agentic AI' topic trending 3× baseline — 11 active researchers at account",
  "6sense MQA score 91 — account in active evaluation window for AI workflow automation",
  "Intent data: 8 stakeholders engaged with competitor comparison content in past 72 hours",
  "High-frequency search activity: 'AI agent ROI calculator', 'enterprise LLM deployment' queries spiked",
];
const HIRING_DESCS = [
  "Posted 23 roles for ML Engineers and AI Product Managers — Q2 budget released",
  "18 open positions: Data Scientists, AI/Automation leads — signals major capability build",
  "LinkedIn: 14 active job listings for 'AI Platform Engineer' and 'Prompt Engineer'",
  "Hired 6 ML engineers from Google and OpenAI alumni network in last 30 days",
  "VP of AI hired from AWS — prior role: leading $200M AI transformation program",
  "New Head of Intelligent Automation posted — reporting directly to CTO",
  "8 open roles for 'LLM Integration' and 'Conversational AI' — product AI roadmap signal",
  "Rapid hiring: 11 AI/ML roles filled in Q1 2026 — budget pre-approved for Q2 tooling",
];
const TECH_DESCS = [
  "Dropped legacy RPA toolset — evaluating AI-native workflow automation to replace Automation Anywhere",
  "Adopted Azure OpenAI Service — signals active LLM integration project underway",
  "HG Insights: Microsoft Copilot pilot expanded from 200 → 1,800 seats — vendor selection Q3",
  "Migrating from Tableau to AI-embedded BI — data infrastructure modernization in progress",
  "Retired Salesforce Einstein pilot — team dissatisfied; evaluating purpose-built AI agents",
  "Tech stack: Added LangChain and vector DB (Pinecone) — active AI development underway",
  "BuiltWith: Detected integration of OpenAI API — likely prototyping custom agent workflows",
  "Dropped IBM Watson contract not renewed — window open for modern AI agent platform",
];
const FUNDING_DESCS = [
  "Q1 2026 earnings call: $2.1B earmarked for digital transformation — AI tooling included",
  "Announced $750M Series D — accelerating AI product roadmap per founder interview",
  "SEC 10-Q filing: $340M incremental capex for AI/ML infrastructure in FY2026",
  "PE sponsor committed $180M follow-on — mandate includes AI-led operational efficiency",
  "Revenue beat by 22% — CFO confirmed $500M AI investment budget unlocked for H2 2026",
  "Government grant secured ($120M) for AI-in-healthcare initiative — procurement imminent",
];
const EXEC_DESCS = [
  "New Chief AI Officer hired from Google DeepMind — mandate to consolidate AI vendor stack",
  "CTO replacement hired from OpenAI — first initiative: evaluating agentic AI platforms",
  "New CDO (Chief Digital Officer) joined from McKinsey Digital — prior champion of AI agents",
  "VP of Engineering promoted; added AI platform governance to remit — signals centralized procurement",
  "Head of Automation (newly created role) onboarded from Accenture AI practice",
  "New Chief Data & AI Officer — replacing fragmented AI vendor relationships with a unified platform",
  "CFO transition complete — incoming CFO known for tech-led cost optimization programs",
  "CIO appointed from competitor who recently standardized on AI agent workflows",
];
const COMPETITIVE_DESCS = [
  "Competitor Automation Anywhere renewal stalled — dissatisfaction signals on G2 reviews platform",
  "UiPath contract expiring Q3 2026 — no renewal discussions initiated; active evaluation underway",
  "IBM Watson license not renewed — internal memo leaked via LinkedIn posts citing capability gaps",
  "Microsoft Copilot pilot failed to scale beyond PoC — team reviewing purpose-built alternatives",
  "Legacy chatbot vendor (Nuance) being phased out — RFP expected Q3 2026",
  "Salesforce Einstein ROI review negative — executive sponsor now open to displacement",
];

const ALL_SIGNAL_POOLS = {
  intent_surge:             INTENT_DESCS,
  hiring_signal:            HIRING_DESCS,
  tech_stack_change:        TECH_DESCS,
  funding_event:            FUNDING_DESCS,
  exec_move:                EXEC_DESCS,
  competitive_displacement: COMPETITIVE_DESCS,
};

const SIGNAL_SOURCES = {
  intent_surge:             ['Bombora', '6sense', 'TechTarget', 'G2'],
  hiring_signal:            ['LinkedIn', 'Indeed', 'Glassdoor', 'LinkedIn Sales Nav'],
  tech_stack_change:        ['HG Insights', 'BuiltWith', 'Slintel', 'Bombora'],
  funding_event:            ['Crunchbase', 'SEC EDGAR', 'PitchBook', 'Company IR'],
  exec_move:                ['LinkedIn', 'Company Press Release', 'ZoomInfo'],
  competitive_displacement: ['G2 Reviews', 'Win/Loss Intelligence', 'LinkedIn', 'Bombora'],
};

// ── ICP criteria breakdown logic ──────────────────────────────────────────
function icpBreakdown(a) {
  const f = Math.min(30, Math.round((a.icp / 100) * 30) + (a.icp > 85 ? 2 : 0));
  const t = Math.min(25, Math.round((a.icp / 100) * 25) + (a.industry.includes('Tech') ? 3 : 0));
  const b = Math.min(25, Math.round((a.inMkt / 100) * 25));
  const s = Math.min(20, a.icp - f - t - b);
  return { firmographic: Math.max(5, f), technographic: Math.max(5, t), behavioral: Math.max(5, b), strategic: Math.max(5, s) };
}

// ── Win/loss detail ────────────────────────────────────────────────────────
const COMPETITORS = ['Salesforce Einstein', 'IBM Watson', 'UiPath', 'Microsoft Copilot', 'Automation Anywhere', 'ServiceNow AI', 'Pegasystems'];
function winLossDetail(a, idx) {
  const competitor = COMPETITORS[idx % COMPETITORS.length];
  const dealValues = ['$180K', '$240K', '$320K', '$420K', '$540K', '$680K', '$800K', '$1.1M', '$1.4M'];
  const dealValue = dealValues[(a.icp + idx) % dealValues.length];

  if (a.wl.includes('Won')) {
    return { outcome: 'Won', reason: 'Competitive displacement', competitor, deal_value: dealValue, closed_date: daysAgo(45 + idx * 3), notes: 'Outperformed on agentic capabilities and integration depth. Champion was CTO.' };
  }
  if (a.wl.includes('Lost - Pricing')) {
    return { outcome: 'Lost', reason: 'Pricing mismatch', competitor, deal_value: dealValue, closed_date: daysAgo(60 + idx * 4), notes: 'Budget allocated to incumbent. Revisit in Q4 when contract expires.' };
  }
  if (a.wl.includes('Lost - Timing')) {
    return { outcome: 'Lost', reason: 'Budget cycle misalignment', competitor: null, deal_value: dealValue, closed_date: daysAgo(90 + idx * 5), notes: 'Entered evaluation too late in fiscal year. Nurture for Q1 cycle.' };
  }
  if (a.wl.includes('Active')) {
    const stages = ['Discovery', 'Demo Completed', 'Technical Evaluation', 'Proposal Sent', 'Negotiation'];
    return { outcome: 'Open', stage: stages[idx % stages.length], deal_value: dealValue, expected_close: daysAgo(-(30 + idx * 7)), notes: 'Champion aligned. Economic buyer engaged. Pricing approved by procurement.' };
  }
  return { outcome: 'Stalled', reason: 'No active budget', notes: 'In nurture track. Revisit when hiring or tech signals increase.' };
}

// ── TAM sizing ─────────────────────────────────────────────────────────────
function tamSizing(a) {
  const tamMap = {
    'Technology & SaaS': 12.4,    'HR Tech & SaaS': 8.7,   'Technology': 18.2,
    'Financial Services': 15.6,   'Healthcare': 14.1,      'Healthcare & Pharma': 11.8,
    'Technology & Manufacturing': 9.3, 'Manufacturing': 7.2, 'Energy': 6.8,
    'Aerospace & Manufacturing': 5.4, 'Telecommunications': 8.1, 'Technology & E-commerce': 10.9,
    'Technology & IT Services': 13.5, 'Technology & Semiconductors': 7.6, 'Automotive & Manufacturing': 9.8,
    'Aviation & Logistics': 4.9, 'Chemicals': 5.1, 'Healthcare & Technology': 12.3,
    'Manufacturing & Technology': 8.4, 'IT & SaaS': 11.2, 'Professional Services & IT': 9.7,
  };
  const tam = tamMap[a.industry] || 8.0;
  const sam = +(tam * 0.22).toFixed(1);
  const som = +(sam * 0.12).toFixed(2);
  const dealSizes = ['$180K', '$240K', '$320K', '$420K', '$540K', '$680K', '$800K'];
  return { tam_size_bn: tam, sam_size_bn: sam, som_size_bn: som, deal_size_est: dealSizes[Math.floor(a.icp / 14)] };
}

// ── Signal generation ──────────────────────────────────────────────────────
function signalsForAccount(a, idx) {
  const signals = [];
  const allTypes = Object.keys(ALL_SIGNAL_POOLS);

  // Number of signals scales with in_market_score
  const count = a.inMkt >= 90 ? 6 : a.inMkt >= 80 ? 5 : a.inMkt >= 70 ? 4 : a.inMkt >= 60 ? 3 : 2;

  // Pick signal types (always include intent_surge for high inMkt, hiring for high icp)
  let types = [];
  if (a.inMkt >= 80) types.push('intent_surge');
  if (a.icp >= 85)   types.push('hiring_signal');
  if (a.inMkt >= 75) types.push('competitive_displacement');

  // Fill remaining with varied types
  for (const t of allTypes) {
    if (!types.includes(t) && types.length < count) types.push(t);
  }
  types = types.slice(0, count);

  types.forEach((type, ti) => {
    const pool = ALL_SIGNAL_POOLS[type];
    const sources = SIGNAL_SOURCES[type];
    const desc = pool[(idx * 3 + ti * 7) % pool.length];
    const source = sources[(idx + ti) % sources.length];

    // Strength: higher for recent high-inMkt signals
    const baseStrength = type === 'intent_surge' ? 8 : type === 'funding_event' ? 7 : type === 'exec_move' ? 8 : 6;
    const strength = Math.min(10, Math.max(4, baseStrength + Math.floor((a.inMkt - 70) / 15)));

    // Recency: higher inMkt = more recent signals
    const daysOffset = ti * Math.floor((110 - a.inMkt) / 12);

    signals.push({
      account_id:   a.id,
      account_name: a.name,
      signal_type:  type,
      source,
      strength,
      score_impact: Math.round(strength * 1.8),
      description:  desc,
      detected_at:  daysAgo(daysOffset + 1, 9 + ti),
      created_at:   new Date().toISOString(),
    });
  });

  return signals;
}

// ── Signal history (12 weeks for top 10 by combined score) ────────────────
function buildSignalHistory() {
  const top10 = [...ACCOUNTS]
    .sort((a, b) => (b.icp + b.inMkt) - (a.icp + a.inMkt))
    .slice(0, 10);

  const history = [];
  for (const a of top10) {
    // Build progression: start lower and rise to current
    const startScore = Math.max(40, a.inMkt - 35);
    for (let w = 11; w >= 0; w--) {
      const progress = (11 - w) / 11; // 0 → 1
      const score = Math.round(startScore + (a.inMkt - startScore) * progress * progress);
      history.push({
        account_id:    a.id,
        account_name:  a.name,
        week_start:    weeksAgo(w),
        in_market_score: Math.min(100, score + Math.round((Math.sin(w) * 3))), // slight wave
        created_at:    new Date().toISOString(),
      });
    }
  }
  return history;
}

// ── Engagement generation ─────────────────────────────────────────────────
const ENG_TYPES    = ['email', 'call', 'video_call', 'demo', 'proposal_sent', 'meeting'];
const ENG_OUTCOMES = ['Positive — moving forward', 'Follow-up scheduled', 'Request for proposal', 'Awaiting decision', 'No response — re-engage', 'Technical questions raised'];
const ENG_NOTES    = [
  'Champion confirmed budget allocated. Decision in 3 weeks.',
  'Discussed integration with existing Salesforce stack. Good fit.',
  'Live demo of agent orchestration impressed VP Engineering.',
  'Proposal for $420K annual contract sent. Legal review started.',
  'Initial outreach — opened email, no reply. Try LinkedIn.',
  'QBR discussion — expressed interest in AI automation roadmap.',
  'Technical POC scope agreed. IT team will coordinate access.',
  'Economic buyer joined last 15 min of call — positive signal.',
];

async function buildEngagements(db) {
  const contactsByAccount = {};
  const contacts = await db.collection('contacts').find({}).toArray();
  contacts.forEach(c => {
    const aid = c.account_id;
    if (!contactsByAccount[aid]) contactsByAccount[aid] = [];
    contactsByAccount[aid].push(c);
  });

  const engagements = [];
  ACCOUNTS.forEach((a, idx) => {
    const accountContacts = contactsByAccount[a.id] || [];
    const count = Math.min(accountContacts.length, a.inMkt >= 80 ? 5 : a.inMkt >= 70 ? 4 : 3);

    for (let i = 0; i < count; i++) {
      const contact = accountContacts[i % Math.max(1, accountContacts.length)];
      const type = ENG_TYPES[(idx + i * 2) % ENG_TYPES.length];
      const outcome = ENG_OUTCOMES[(idx + i) % ENG_OUTCOMES.length];
      const notes = ENG_NOTES[(idx * 2 + i) % ENG_NOTES.length];
      const daysOffset = i * Math.floor((110 - a.inMkt) / 12) + 1;

      engagements.push({
        account_id:   a.id,
        account_name: a.name,
        contact_id:   contact ? contact._id.toString() : null,
        contact_name: contact ? contact.name : 'Unknown',
        contact_title: contact ? contact.title : '',
        type,
        date:         daysAgo(daysOffset, 14 + i),
        outcome,
        notes,
        created_by:   'Sales Team',
        created_at:   new Date().toISOString(),
      });
    }
  });
  return engagements;
}

// ── Account intelligence documents ────────────────────────────────────────
const SDR_BRIEFS = [
  "High-fit account actively building AI automation capabilities — procurement team engaged. Reference similar deal with {comp}.",
  "Strong intent signals and recent exec hire (Chief AI Officer) signal imminent vendor evaluation. Open with ROI framing.",
  "Budget confirmed via earnings call. Champion is VP Engineering — AI agent consolidation is top Q3 priority.",
  "Competitive displacement opportunity: current {comp} pilot underperforming. Position as modern alternative.",
  "Hiring 15+ AI roles signals investment phase — introduce now while budget is being allocated for tooling.",
  "Account won via competitive displacement 6 months ago. Expand opportunity: upsell second department.",
];
const AE_DEPTHS = [
  "Economic buyer: CFO (budget approved $2M for AI tooling). Technical buyer: CTO (wants API-first, enterprise SLAs). Champion: VP of Automation (drove last RFP). Key risk: procurement prefers known vendors — lead with case studies from same industry.",
  "3-person buying committee mapped. Champion aligned, but Economic buyer not yet engaged. Recommend exec intro via mutual LinkedIn connection. Competing against Microsoft Copilot (price advantage) — counter with specialization + support.",
  "Q3 2026 budget cycle active. Prior loss due to pricing — rebid with flexible packaging. New CFO is cost-focused; build ROI model showing 6-month payback. Technical evaluation scheduled — ensure sandbox access within 72 hours.",
  "Account in 'won' status — expansion opportunity in 2 additional BUs. Current champion has budget authority for sub-$500K. Frame as 'Center of Excellence' rollout. QBR in 3 weeks — prepare usage metrics and expansion roadmap.",
  "Long sales cycle expected (6-9 months) due to procurement policy. Engage Legal early with GDPR/SOC2 docs. Build internal champion coalition — at least 3 stakeholders aligned before proposal stage.",
];
const PAIN_POINTS_POOL = [
  ["Legacy RPA tools not scaling to complex workflows", "AI model governance and compliance gaps", "Fragmented vendor landscape driving cost overhead"],
  ["Manual data processing slowing decision velocity", "AI initiatives siloed across departments", "Lack of real-time intelligence for sales and ops teams"],
  ["High cost of custom AI development", "No unified view of customer/market data", "Compliance and auditability requirements for AI outputs"],
  ["Slow time-to-insight from data engineering bottlenecks", "Executive pressure to show AI ROI in 6 months", "Integration complexity with existing ERP/CRM stack"],
];
const INITIATIVES_POOL = [
  ["AI-led process automation (Q3 2026)", "Consolidation of AI vendor stack (1 platform)", "Generative AI rollout for customer-facing teams"],
  ["Digital transformation program — Year 2 of 3", "Real-time market intelligence platform build", "AI governance framework implementation"],
  ["AI center of excellence launch", "Sales AI enablement initiative", "Back-office automation ROI program"],
  ["Agentic AI PoC in procurement (Q2)", "Enterprise LLM deployment with guardrails", "Predictive analytics for supply chain"],
];
const NEXT_ACTIONS = [
  "Schedule exec alignment call with VP Engineering and CDO",
  "Send ROI model and case study from similar industry win",
  "Request technical POC environment within 72 hours",
  "Arrange joint call with customer reference (same segment)",
  "Submit pricing proposal before budget freeze (end of month)",
  "Re-engage after 30 days — monitor signal for budget trigger",
];
const BUYING_ROLES_POOL = ['Economic Buyer', 'Technical Evaluator', 'Champion', 'Procurement', 'End User'];

function buildIntelligence() {
  return ACCOUNTS.map((a, idx) => {
    const committeeCount = a.inMkt >= 85 ? 5 : a.inMkt >= 70 ? 4 : 3;
    const coverage = Math.round((committeeCount / 5) * 100);
    const sdr = SDR_BRIEFS[idx % SDR_BRIEFS.length].replace('{comp}', COMPETITORS[idx % COMPETITORS.length]);
    const ae = AE_DEPTHS[idx % AE_DEPTHS.length];
    const pain = PAIN_POINTS_POOL[idx % PAIN_POINTS_POOL.length];
    const initiatives = INITIATIVES_POOL[idx % INITIATIVES_POOL.length];
    const action = NEXT_ACTIONS[idx % NEXT_ACTIONS.length];

    return {
      account_id:  a.id,
      account_name: a.name,
      sdr_brief:   sdr,
      ae_depth:    ae,
      pain_points: pain,
      key_initiatives: initiatives,
      buying_committee_coverage: coverage,
      committee_size: committeeCount,
      next_best_action: action,
      last_updated: new Date().toISOString(),
      created_at:   new Date().toISOString(),
    };
  });
}

// ── Main ───────────────────────────────────────────────────────────────────
async function run() {
  const client = new MongoClient(process.env.Mongodb_URI);
  await client.connect();
  const db = client.db(process.env.Mongodb_Database_name);

  console.log('\n🌱 Prophet ICP Seed Script — 2026-06-08');
  console.log('==========================================\n');

  // ── 1. Update accounts with new fields ──────────────────────────────────
  console.log('1/5 Updating accounts with TAM, ICP breakdown, win/loss detail...');
  let accUpdated = 0;
  for (let i = 0; i < ACCOUNTS.length; i++) {
    const a = ACCOUNTS[i];
    const tam = tamSizing(a);
    const breakdown = icpBreakdown(a);
    const wlDetail = winLossDetail(a, i);

    await db.collection('accounts').updateOne(
      { _id: new (require('mongodb').ObjectId)(a.id) },
      { $set: {
          tam_size_bn:            tam.tam_size_bn,
          sam_size_bn:            tam.sam_size_bn,
          som_size_bn:            tam.som_size_bn,
          deal_size_est:          tam.deal_size_est,
          icp_criteria_breakdown: breakdown,
          win_loss_detail:        wlDetail,
          updated_at:             new Date().toISOString(),
      }},
      { upsert: false }
    );
    accUpdated++;
  }
  console.log(`   ✓ ${accUpdated} accounts updated\n`);

  // ── 2. Seed signals collection ───────────────────────────────────────────
  console.log('2/5 Seeding signals collection...');
  await db.collection('signals').drop().catch(() => {});
  const allSignals = ACCOUNTS.flatMap((a, idx) => signalsForAccount(a, idx));
  const sigResult = await db.collection('signals').insertMany(allSignals);
  console.log(`   ✓ ${sigResult.insertedCount} signals inserted\n`);

  // ── 3. Seed signal_history collection ────────────────────────────────────
  console.log('3/5 Seeding signal_history (12-week trend for top 10 accounts)...');
  await db.collection('signal_history').drop().catch(() => {});
  const history = buildSignalHistory();
  const histResult = await db.collection('signal_history').insertMany(history);
  console.log(`   ✓ ${histResult.insertedCount} weekly snapshots inserted\n`);

  // ── 4. Seed engagements collection ───────────────────────────────────────
  console.log('4/5 Seeding engagements collection...');
  await db.collection('engagements').drop().catch(() => {});
  const engDocs = await buildEngagements(db);
  const engResult = await db.collection('engagements').insertMany(engDocs);
  console.log(`   ✓ ${engResult.insertedCount} engagements inserted\n`);

  // ── 5. Seed account_intelligence collection ───────────────────────────────
  console.log('5/5 Seeding account_intelligence collection...');
  await db.collection('account_intelligence').drop().catch(() => {});
  const intel = buildIntelligence();
  const intelResult = await db.collection('account_intelligence').insertMany(intel);
  console.log(`   ✓ ${intelResult.insertedCount} intelligence documents inserted\n`);

  // ── Summary ──────────────────────────────────────────────────────────────
  const collections = await db.listCollections().toArray();
  console.log('==========================================');
  console.log('✅ Seed complete! Collection summary:');
  for (const col of collections) {
    const count = await db.collection(col.name).countDocuments();
    console.log(`   ${col.name}: ${count} documents`);
  }

  await client.close();
}

run().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
