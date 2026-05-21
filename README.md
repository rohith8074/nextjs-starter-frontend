# CohnReznick Advisory Agentic AI

Agentic junior analyst prototype for transaction advisory — 36-month trial-balance analysis with human-reviewed diligence output. Built with Next.js 15.

---

## What This App Does

This workbench helps CohnReznick advisory teams:

- Upload and normalize 36 months of trial-balance data
- Detect anomalies in revenue, payroll, AR, costs, and margins
- Explain drivers with cross-account analysis
- Generate management follow-up questions
- Track issues with severity and source traceability
- Review findings in a mandatory human-in-the-loop inbox
- Draft diligence reports into firm templates

---

## Pages

| Page | What it does |
|------|-------------|
| `/` | Dashboard — material findings, active diligences, quick actions |
| `/tools/skills/anomaly-detection` | Review anomalies (approve / edit / reject) |
| `/tools/skills/trial-balance-ingestion` | Upload and normalize TB data |
| `/tools/skills/anomaly-detection` | Flag material account movements |
| `/tools/skills/driver-analysis` | Cross-account driver explanations |
| `/tools/skills/follow-up-questions` | Management question generation |
| `/tools/skills/issue-tracker` | Severity-ranked issue log |
| `/tools/skills/report-drafting` | Populate diligence report template |
| `/tools/skills` | Browse all workflows |
| `/tools` | Integrations and data sources |
| `/tools/architecture` | Agent architecture layers |
| `/tools/files` | Workspace file browser |
| `/settings` | Team members and roles |

---

## Getting Started

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

```env
LYZR_API_KEY=          # Copy to .env.local — enables live Lyzr agent
LYZR_AGENT_ID=6a0e16c3f1329e6387b791a0  # CohnReznick advisory agent

# Verify live agent + JSON parsing:
# node scripts/verify-live-agent.mjs
SUPABASE_URL=          # Optional
SUPABASE_ANON_KEY=     # Optional
```

Without Lyzr credentials, the app runs in **demo mode** with PoC sample outputs.

---

## PoC Sample Data

Use the **PoC Sample** toggle on any workflow page, or open with `?sample=true`. Demo engagement: **TargetCo Acquisition**.

---

## Tech Stack

Next.js 15 · TypeScript · Tailwind CSS · shadcn/ui · Framer Motion · Redux Toolkit · Lyzr AI API
# CohnReznick
