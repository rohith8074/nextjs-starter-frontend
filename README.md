# Total Rewards Advisory AgenticOS

A production-ready AI agent dashboard built with Next.js 15, designed for benefits consultants to manage client engagements, run AI-powered advisory workflows, and synthesize recommendations using Lyzr AI.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Pages & Routes](#pages--routes)
- [API Routes](#api-routes)
- [Components](#components)
- [Hooks](#hooks)
- [State Management](#state-management)
- [Design System](#design-system)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Key Architectural Patterns](#key-architectural-patterns)

---

## Overview

This application is a **Total Rewards Advisory AgenticOS** — an intelligent consulting platform that allows HR/benefits consultants to:

- Run AI-powered advisory journeys (survey design, policy analysis, competitive benchmarking, synthesis)
- Chat with an agent that understands engagement context, client workspaces, and skill definitions
- Track active client engagements and market insights on a live dashboard
- Manage integrations with Gmail, Google Drive, Salesforce, Slack, ADP, and more
- Configure agent skills, review architecture, and navigate a file system of knowledge assets

---

## Features

### Dashboard
- Welcome hero with contextual search bar and file attachment
- Quick action chips for common journeys
- Suggested actions panel based on active engagements
- Market Insights cards with severity levels (critical, warning, positive, info)
- Active Engagements tracker with progress across Survey → Policy → Competitive → Synthesis
- Integration logos strip (Gmail, Google Calendar, Slack, LinkedIn, Salesforce, SAP, UKG, Greenhouse, Deel, ADP)

### Agent Console (`/console`)
- Real-time streaming chat with the advisory agent
- Live pipeline activity stream showing each step (phases, skill loading, file fetching, integrations)
- Auto-collapsing pipeline summary when complete
- File preview modal with rendered Markdown for knowledge base documents
- Right sidebar: Skill Journeys, Knowledge Base, Workspace Files, Compliance rules
- Quick action cards for common engagement prompts
- Stop-stream button during active generation

### Advisory Journey Skills
Each skill is a standalone form → stream → output page:

| Skill | Route | Description |
|-------|-------|-------------|
| Survey Designer | `/tools/skills/survey-designer` | Generates tailored employee benefit surveys |
| Policy Analyzer | `/tools/skills/policy-analyzer` | Gap assessment with severity ratings |
| Competitive Benchmarker | `/tools/skills/competitive-benchmarker` | Market position matrix vs competitors |
| Synthesis & Recommend | `/tools/skills/synthesis-recommender` | 3-scenario recommendation report |

All skills share a two-panel `JourneyLayout`: form inputs on the left, live streaming output on the right with pipeline activity and rendered Markdown.

### Tools & Config
- **Skills Library** — Card index of all available skills with categories, integrations, and launch links
- **Integrations** — Hub for connecting external services
- **Agent Architecture** — 6-layer visual breakdown of the agent system
- **File System** — Interactive file tree for browsing knowledge assets and workspace files

### Settings
- User management table (5 users with roles: Admin, Editor, Viewer)
- Admin can change roles via animated dropdown popover
- Admin can remove users with animated slide-out transition
- Role permissions reference table
- Stats cards for team overview

---

## Tech Stack

| Category | Technology |
|----------|-----------|
| Framework | Next.js 15.1.7 (App Router) |
| Language | TypeScript 5 |
| Styling | Tailwind CSS v4 + CSS custom properties |
| UI Primitives | shadcn/ui (Radix UI) |
| Icons | Lucide React + Tabler Icons |
| Animations | Framer Motion |
| State Management | Redux Toolkit |
| Forms | React Hook Form + Zod |
| Tables | TanStack Table v8 |
| Charts | Recharts |
| Backend / DB | Supabase (PostgreSQL) |
| AI Integration | Lyzr AI Agent API |
| Markdown Rendering | react-markdown + remark-gfm |
| Fonts | Inter, Playfair Display, JetBrains Mono |
| Drag & Drop | dnd-kit |
| Toasts | Sonner |

---

## Project Structure

```
nextjs-starter-kit/
├── src/
│   ├── app/                                   # Next.js App Router
│   │   ├── api/                               # API route handlers
│   │   │   ├── agent/
│   │   │   │   ├── chat/route.ts              # Lyzr agent chat (SSE streaming)
│   │   │   │   ├── dashboard/route.ts         # Dashboard data
│   │   │   │   ├── files/route.ts             # Knowledge base file serving
│   │   │   │   ├── integrations/route.ts      # Integration status
│   │   │   │   └── journey/execute/route.ts   # Skill journey execution (SSE)
│   │   │   └── chat/
│   │   │       ├── route.ts                   # General chat endpoint
│   │   │       └── status/route.ts            # Async job status polling
│   │   ├── console/page.tsx                   # Agent Console
│   │   ├── settings/page.tsx                  # User settings & management
│   │   ├── tools/
│   │   │   ├── page.tsx                       # Tools hub
│   │   │   ├── architecture/page.tsx          # Agent architecture viewer
│   │   │   ├── files/page.tsx                 # File system browser
│   │   │   └── skills/
│   │   │       ├── page.tsx                   # Skills library index
│   │   │       ├── survey-designer/page.tsx
│   │   │       ├── policy-analyzer/page.tsx
│   │   │       ├── competitive-benchmarker/page.tsx
│   │   │       └── synthesis-recommender/page.tsx
│   │   ├── globals.css                        # Tailwind v4 + design tokens
│   │   ├── layout.tsx                         # Root layout (fonts, Redux, sidebar)
│   │   ├── page.tsx                           # Dashboard home
│   │   └── StoreProvider.tsx                  # Redux provider wrapper
│   │
│   ├── components/
│   │   ├── ui/                                # shadcn/ui components (37 total)
│   │   │   ├── app-sidebar.tsx                # Sidebar nav data & structure
│   │   │   ├── nav-main.tsx                   # Collapsible nav with sub-menus
│   │   │   ├── nav-journeys.tsx               # Advisory Journeys section
│   │   │   ├── nav-secondary.tsx              # Bottom nav (Settings)
│   │   │   ├── nav-user.tsx                   # User profile footer
│   │   │   ├── sidebar.tsx                    # Core sidebar primitives
│   │   │   ├── data-table.tsx                 # Full-featured data table
│   │   │   ├── chart.tsx                      # Recharts wrapper
│   │   │   └── ...                            # badge, button, card, dialog, etc.
│   │   ├── dashboard/
│   │   │   ├── SearchBar.tsx                  # Hero search bar + integrations strip
│   │   │   ├── InsightRow.tsx                 # Market insight row
│   │   │   ├── EngagementCard.tsx             # Client engagement card
│   │   │   └── MetricCard.tsx                 # KPI metric card
│   │   ├── journey-layout.tsx                 # Two-panel layout for skill pages
│   │   ├── logo/Logo.tsx                      # Lyzr SVG logo
│   │   └── sidebar/SidebarLayout.tsx          # App-level sidebar wrapper
│   │
│   ├── hooks/
│   │   ├── use-chat-stream.ts                 # SSE chat streaming hook
│   │   ├── use-journey-stream.ts              # SSE journey execution hook
│   │   └── use-mobile.tsx                     # Responsive breakpoint detection
│   │
│   └── lib/
│       ├── types.ts                           # Shared TypeScript interfaces
│       ├── utils.ts                           # cn() class name utility
│       ├── store.ts                           # Redux store configuration
│       ├── hook.ts                            # Typed Redux hooks
│       ├── sample-data.ts                     # Dev mock data for journeys
│       ├── data/data.json                     # Static config / sample data
│       ├── lyzr-api/agentChat.ts              # Lyzr API client
│       ├── supabase/
│       │   ├── supabase.ts                    # Supabase client initialization
│       │   └── jobStorage.ts                  # Async job CRUD operations
│       └── features/api/api.ts                # Redux API slice
```

---

## Pages & Routes

| Route | Purpose |
|-------|---------|
| `/` | Dashboard — hero search, market insights, active engagements |
| `/console` | Agent Console — streaming chat with full pipeline visibility |
| `/settings` | User management — roles and access control |
| `/tools` | Tools hub — integrations and config overview |
| `/tools/skills` | Skills Library — index of all advisory skills |
| `/tools/skills/survey-designer` | Run Survey Designer journey |
| `/tools/skills/policy-analyzer` | Run Policy Analyzer journey |
| `/tools/skills/competitive-benchmarker` | Run Competitive Benchmarker journey |
| `/tools/skills/synthesis-recommender` | Run Synthesis & Recommend journey |
| `/tools/architecture` | Agent architecture — 6-layer visual breakdown |
| `/tools/files` | File System — knowledge base and workspace file browser |

---

## API Routes

### `POST /api/agent/chat`
Streams agent responses via **Server-Sent Events (SSE)**. Accepts a `messages` array plus optional `skill` and `client` context.

| Event type | Description |
|------------|-------------|
| `phase` | Pipeline phase boundary (e.g. "Discovery", "Execution") |
| `skill_loading` | Skill SOUL.md / RULES.md loaded |
| `file_fetch` | Knowledge base file being read |
| `integration_check` | External service status checked |
| `llm_start` | LLM generation begins |
| `delta` | Streamed output token chunk |
| `done` | Stream complete |
| `error` | Error during execution |

### `POST /api/agent/journey/execute`
Executes a specific skill journey with form inputs. Streams SSE events identical to the chat route, with a full Markdown output assembled at completion. Accepts `FormData` with skill name, inputs JSON, and an optional file attachment.

### `GET /api/agent/files?path=...`
Serves Markdown file content from two locations:
- `knowledge/docs/{file}` — shared methodology docs, industry benchmarks, policy templates
- `workspace/{client}/{file}` — per-client engagement files (briefs, assessments, surveys)

### `GET /api/agent/integrations`
Returns configured integrations with status: `configured`, `requires_setup`, or `available`.

### `GET /api/chat/status?jobId=...`
Polls async job completion status from Supabase for long-running operations.

---

## Components

### `SearchBar`
Hero search input on the dashboard:
- Pill-shaped glass-morphism input (`rounded-[18px]`)
- File attachment (paperclip), mic, and send buttons
- Integration logos strip using Clearbit logo API for brand icons
- Quick action chips linking to the console with pre-filled prompts
- Animated suggested actions panel with client logos

### `JourneyLayout`
Shared two-panel layout used by all four skill pages:
- **Left panel** (340–380px): form fields, execute button, sample data toggle
- **Right panel** (flex-1): live SSE pipeline activity → rendered Markdown output
- Inline file previews within pipeline steps
- Exported sub-components: `FormField`, `FormInput`, `FormSelect`, `CheckboxGroup`, `SampleDataToggle`

### `AgentPipelineStream` *(console page)*
Animates live SSE pipeline events as a step list:
- Phase dividers, type-specific icons, category colour coding
- Inline file content previews per step
- Integration status badges: ACTIVE / NEEDS SETUP / AVAILABLE
- Auto-collapses to a summary pill 800ms after completion; click to expand

### `EngagementCard`
Client engagement card with:
- Industry tag and last-activity timestamp
- Progress tracker: Survey → Policy → Competitive → Synthesis (glowing filled vs empty dots)
- Color-coded engagement type badge

### `InsightRow`
Market insight row with severity icon (critical / warning / positive / info), bold headline, summary text, and hover-reveal action link.

---

## Hooks

### `useChatStream()`
```ts
const {
  messages,        // ChatMessage[]
  isStreaming,     // boolean
  activeEvents,    // ChatEvent[] — current pipeline steps
  activeFiles,     // string[]   — files being read
  detectedSkills,  // string[]   — skills identified from context
  detectedClient,  // string     — client name parsed from input
  sendMessage,     // (text: string) => void
  stopStream,      // () => void
} = useChatStream();
```
Connects to `/api/agent/chat` via SSE, parses all event types, incrementally assembles agent message content, and surfaces pipeline metadata to the UI.

### `useJourneyStream()`
```ts
const { state, execute } = useJourneyStream();
// state: { status: 'idle'|'running'|'done'|'error', activities, output, error }
// execute(skillId: string, inputs: Record<string, unknown>, file?: File)
```
Connects to `/api/agent/journey/execute`. Streams activity events and delta chunks, assembling the final Markdown output. Supports optional file uploads via `FormData`.

---

## State Management

Redux Toolkit with a single store:

```
src/lib/store.ts          → configureStore with API middleware
src/lib/hook.ts           → useAppDispatch, useAppSelector (typed)
src/lib/features/api/     → RTK Query API slice
```

Most page-level state (form fields, streaming state, UI toggles) is local React `useState`. Redux handles API response caching and async job tracking.

---

## Design System

### Typography
| Variable | Font | Usage |
|----------|------|-------|
| `--font-inter` | Inter | Body, labels, UI text |
| `--font-playfair` | Playfair Display | All headings h1–h6 |
| `--font-jetbrains` | JetBrains Mono | Code, file names, pipeline steps |

### Color Tokens
| Token | Hex | Usage |
|-------|-----|-------|
| `--background` | `#F6F1EA` | Page background |
| `--foreground` | `#2E1F16` | Primary text |
| `--primary` | `#7B4A24` | Buttons, active states, accents |
| `--card` | `#FBF8F4` | Card/panel backgrounds |
| `--border` | `#E7DED4` | Dividers and borders |
| `--muted-foreground` | `#8A7B6C` | Secondary / helper text |
| `--sidebar` | `#F3EEE8` | Sidebar background |
| `--sidebar-accent` | `#E8DED3` | Active sidebar item background |

### Border Radius
| Usage | Value |
|-------|-------|
| Cards, modals (`--radius`) | 16px |
| Sidebar menu buttons | 10px |
| Search bar (pill) | 18px |

### Utility Classes
| Class | Description |
|-------|-------------|
| `.glass-card` | White 65%, blur 24px, `rgba(0,0,0,0.03)` shadow |
| `.glass` | Header/footer bars — white 72%, blur 20px |
| `.glass-input` | Form inputs — white 55%, blur 12px |
| `.app-bg` | Page background with 32px grid pattern + radial gradients |
| `.prose-agent` | Styled Markdown renderer for agent output |

### Sidebar Section Labels
- Color: `#B18463`, size: 11px, uppercase, letter-spacing: 0.08em
- Applied via `[data-sidebar="group-label"]` CSS override

---

## Getting Started

### Prerequisites
- Node.js 18.17+
- npm / yarn / pnpm

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd nextjs-starter-kit

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Fill in your credentials (see Environment Variables below)

# Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm start
```

### Linting

```bash
npm run lint
```

---

## Environment Variables

Create a `.env.local` file in the project root:

```env
# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-supabase-anon-key

# Lyzr AI
LYZR_API_KEY=your-lyzr-api-key
LYZR_AGENT_ID=your-default-agent-id

# Optional: per-skill agent IDs
LYZR_SURVEY_AGENT_ID=
LYZR_POLICY_AGENT_ID=
LYZR_BENCHMARKER_AGENT_ID=
LYZR_SYNTHESIS_AGENT_ID=
```

---

## Key Architectural Patterns

### 1. Server-Sent Events (SSE) Streaming
Both the chat console and skill journeys use SSE for real-time output. The API route writes `Content-Type: text/event-stream` responses; the client hooks read them via the `ReadableStream` API and dispatch typed events into React state for incremental UI updates.

```
User input → POST /api/agent/... → SSE stream → hook parses events → React state → UI renders live
```

### 2. Shared Journey Layout
All four skill pages use a single `JourneyLayout` component. Each page only needs to declare its form fields and call `execute()` — the pipeline stream, output panel, error handling, and sample data toggle are handled entirely by the shared layout.

### 3. Sidebar Navigation Architecture
The sidebar uses shadcn/ui's `Sidebar` primitives with `variant="sidebar"` (not `"inset"`) to prevent a visual gap when content scrolls. Three logical nav sections render in order:
1. `NavMain` — Dashboard, Agent Console
2. `NavJourneys` — Advisory Journeys (Survey Designer, Policy Analyzer, Competitive Benchmarker, Synthesis & Recs)
3. `NavMain` — Tools & Config (collapsible with 4 sub-items)

### 4. Async Job Pattern with Supabase
Long-running operations use a job queue backed by Supabase:
- `POST /api/chat` creates a job record and returns a `jobId`
- `GET /api/chat/status?jobId=...` polls for completion
- `jobStorage.ts` provides typed helpers: `createJob`, `updateJob`, `appendResult`, `getJobStatus`

### 5. Knowledge Base File Serving
`/api/agent/files` serves Markdown content from two namespaces:
- `knowledge/docs/` — shared assets (methodology guides, industry benchmarks, sample policies)
- `workspace/{client}/` — client-specific files (engagement briefs, assessments, survey drafts)

The file preview modal in the console and inline pipeline previews both consume this endpoint.

### 6. CSS Variable Design Token System
All colors are defined as HSL CSS variables in `:root` and consumed through Tailwind v4's `@theme inline` block. Every utility like `bg-primary` or `text-muted-foreground` resolves to a CSS variable at runtime — making the entire theme changeable from a single block in `globals.css` with no Tailwind config file needed.
