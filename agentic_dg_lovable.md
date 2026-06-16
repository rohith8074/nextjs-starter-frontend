# Prophet × Lyzr — B2B Enterprise Demand Generation Workbench
**Source:** https://agentic-dg.lovable.app/
*Working Draft · June 2026*

---

## 1. Executive Summary & Page Layout
The landing page presents the **Prophet × Lyzr — B2B Enterprise Demand Generation Workbench**, an enterprise-ready system designed to connect data ingestion, intelligence modeling, and tactical sales workflows. 

---

## 2. Detailed System Architecture & Layers

### Layer 1: The Enterprise Intelligence Layer
A unified reasoning engine that translates unstructured data into structured enterprise signals across **8 Core Capabilities**:
1. **ICP Scoring & Multi-Dimensional Fit**: Computes high/medium/low ICP fit based on buyer signals.
2. **Technographic Mining & Stack Mapping**: Detects active software installations and version upgrades.
3. **Signal Clustering & Intent Synthesis**: Consolidates separate signals (e.g., job postings + search surges) into one high-confidence buy window.
4. **Executive Persona Profiling**: Profiles target executives using career history and public records.
5. **Multi-Channel Message Personalization**: Creates customized outreach sequences tailored to specific personas and pain points.
6. **Context-Aware Objection Handling**: Prepares counter-responses based on competitive or pricing intelligence.
7. **Dynamic ROI & Business Case Modeling**: Builds custom ROI equations using target company operational metrics.
8. **Automated Security & Compliance Mapping**: Identifies SOC2 requirements, regulatory hurdles, and compliance pathways.

---

### Data Sources
Prophet unifies information from three main areas:
* **First-Party Systems**: CRM data (Salesforce, HubSpot) and Conversational Intelligence (Gong, Chorus).
* **Third-Party Providers**: Licensed firmographic (ZoomInfo, LeadIQ), technographic (HG Insights, BuiltWith), and intent data (6sense, Bombora).
* **Public Web Data**: Financial reports (SEC EDGAR, 10-K filings), job listings (LinkedIn, Indeed), and news (Google News, PR Newswire).

---

### Process Flow
The engine operates on a four-stage continuous loop:
1. **Detect**: Continuously monitors and captures intent signals and tech stack triggers.
2. **Enrich**: Maps the target account's buying committee and deep firmographics.
3. **Synthesize**: Evaluates fit using strategic frameworks (e.g., MEDDIC).
4. **Compose**: Generates personalized outreach assets, decks, and briefs.

---

### Signal Example (Chronological Maturation Timeline)
* **Month 1 (Job Opening Trigger)**: Target posts a "Head of Digital Partnership" job asking for API experience.
* **Month 2 (Search Intent Surge)**: Intent surge detected for "B2B insurance integration templates".
* **Month 3 (Executive Transition)**: Target hires a new VP of Partnerships from a competitor.
* **Month 3 (Action Stage)**: Prophet flags the opportunity to the Account Executive (AE), generating a tailored point-of-view presentation targeting their specific API integration challenge.

---

## 3. SDR & AE Workflows (Tactical Layers)

The system splits tasks into two role-based dashboards:

### SDR Workflow (Create the Opportunity)
* **S1: List Building & Domain Filtering** - Filters domains based on target parameters.
* **S2: Signal Prioritization** - Ranks leads by signal strength and intent velocity.
* **S3: Contact Enrichment** - Maps out key email addresses, phone numbers, and social profiles.
* **S4: Sequence & Message Composition** - Writes personalized, multi-stage outreach sequences.
* **S5: Sequence Execution** - Runs automated email schedules and tasks.
* **S6: Response Classification** - Categorizes incoming email replies (OOF, unsub, interested, booking).
* **S7: Initial Qualification (BANT)** - Verifies budget, authority, need, and timeline.
* **S8: AE Handoff & Booking** - Automatically maps prospects to available AE calendar links.

### AE Workflow (Win the Deal)
* **A1: Pre-meeting Intelligence Brief** - Generates target company briefings, pain-point sheets, and stakeholder mapping.
* **A2: Discovery Note Synthesis** - Transcribes and summarizes live meeting notes.
* **A3: Buying Committee Mapping** - Identifies champions, decision makers, and blockers.
* **A4: Solution Positioning & Demo Customization** - Creates tailor-made slides based on discovery inputs.
* **A5: Business Case & ROI Modeling** - Computes specific ROI metrics and custom business equations.
* **A6: Proposal Development & Compliance Review** - Drafts contract proposals aligned with security guidelines.
* **A7: Concession & Negotiation Routing** - Simulates pricing variations and tracks negotiation ranges.
* **A8: Post-Close CS Handoff** - Exports customer parameters and objectives directly to the customer success team.

---

## 4. Deployment Architectures

Clients can deploy the workbench using one of three options:

1. **Option A: Standalone Application**
   * *Characteristics*: Fast to deploy, zero API dependency, but requires context switching and batch syncing.
2. **Option B: Hybrid Widget (Recommended)**
   * *Characteristics*: Strategy is configured in the standalone workbench, but insights are surfaced in real-time inside Salesforce/HubSpot via an embedded UI widget.
3. **Option C: CRM-Native Embedded**
   * *Characteristics*: Runs completely inside Salesforce AppExchange or HubSpot Marketplace, offering zero context switching but requires longer development timelines.

---

## 5. Orchestration Engine Details

* **Data Ingestion**: Integrates directly with ZoomInfo, 6sense, HG Insights, Salesforce, Gong, and SEC EDGAR.
* **Flywheel Database**: Gathers past campaign performance, win/loss patterns, and industry benchmarks to improve predictions.
* **Capability Chain**: Outlines how one output triggers the next (e.g., Intent Surge ➔ Account Intel ➔ Messaging ➔ Outreach ➔ Call Prep).
* **Workflow Routing**: Formats outputs contextually based on the user's role (SDR vs. AE).
* **Forecast Enrichment**: Enriches the CRM with account intelligence, stakeholder engagement depth, and discovery quality scores to improve native forecasting accuracy.
