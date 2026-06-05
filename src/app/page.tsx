"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Info, Briefcase } from "lucide-react";
import { useRouter } from "next/navigation";
import { EngagementCard } from "@/components/dashboard/EngagementCard";
import { InsightRow } from "@/components/dashboard/InsightRow";
import { SearchBar } from "@/components/dashboard/SearchBar";
import Logo from "@/components/logo/Logo";
import { useTheme } from "@/lib/themes/ThemeProvider";
import type { DashboardInsight, EngagementData, SuggestedAction } from "@/lib/types";

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } },
} as const;

const INSIGHTS: DashboardInsight[] = [
  { 
    id: "i1", 
    severity: "critical", 
    headline: "4 deals below margin floor", 
    summary: "Bad Bunny São Paulo, Rosalía Madrid, Russell Peters Dubai + 1 more sitting under the 12% margin policy — approval queue waiting.", 
    category: "benefits", 
    actionLabel: "Review queue" 
  },
  { 
    id: "i2", 
    severity: "warning", 
    headline: "Mumbai venue capacity tight", 
    summary: "Only 2 active stadium-grade venues for upcoming Diljit + Taylor Swift dates — recommend opening MMRDA Grounds talks early.", 
    category: "retirement", 
    actionLabel: "Open venue search" 
  },
  { 
    id: "i3", 
    severity: "positive", 
    headline: "Europe leg margins trending up", 
    summary: "j.morales' Europe + LatAm portfolio averaged 15.2% margin this month — top-quartile across all promoters.", 
    category: "dental", 
    actionLabel: "Investigate" 
  },
  { 
    id: "i4", 
    severity: "critical", 
    headline: "Pre-sale demand spiking in SEA", 
    summary: "Southeast-Asia pre-sale conversions jumped 23% week-over-week — schedule the SZA + Bad Bunny Asia legs sooner.", 
    category: "leave", 
    actionLabel: "Plan a tour" 
  },
];

const ENGAGEMENTS: EngagementData[] = [
  { 
    id: "e1", 
    client: "Bad Bunny", 
    type: "LATIN AMERICA STADIUM TOUR", 
    progress: { survey: true, policy: true, competitive: false, synthesis: false }, 
    lastActivity: "2 hours ago", 
    industry: "Concert" 
  },
  { 
    id: "e2", 
    client: "Diljit Dosanjh", 
    type: "INDIA + SEA RUN", 
    progress: { survey: true, policy: true, competitive: false, synthesis: false }, 
    lastActivity: "Yesterday", 
    industry: "Bollywood" 
  },
  { 
    id: "e3", 
    client: "Rosalía", 
    type: "SPAIN + MEXICO INDOOR TOUR", 
    progress: { survey: true, policy: true, competitive: false, synthesis: false }, 
    lastActivity: "3 days ago", 
    industry: "Latin" 
  },
];

const SUGGESTED_ACTIONS: SuggestedAction[] = [
  { client: "Bad Bunny", label: "Approve below-margin pricing", detail: "Approve São Paulo and Rosalía Madrid pricing exceptions", href: "/pipeline" },
  { client: "Russell Peters", label: "Renegotiate vendor pricing", detail: "Renegotiate venue rates for Dubai comedy special", href: "/console" },
  { client: "Diljit Dosanjh", label: "Run venue optimization", detail: "Optimize arenas for upcoming India + SEA run", href: "/console" },
  { client: "Iron Maiden", label: "Plan a new tour", detail: "Draft standard schedule outline for stadium-grade leg", href: "/tools/skills/survey-designer" },
  { client: "Rosalía", label: "Review pricing exception", detail: "Review pricing compliance and margin gap", href: "/pipeline" },
];

export default function Dashboard() {
  const router = useRouter();
  const { current } = useTheme();
  const [query, setQuery] = useState("");

  // Always show all 4 insights directly as requested
  const displayed = INSIGHTS;

  return (
    <div className="px-4 py-5 sm:px-6 max-w-[1050px] mx-auto space-y-8">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center justify-center text-center min-h-[calc(100vh-12.5rem)]">
        <div className="mb-4 flex items-center gap-2.5">
          {current.logoUrl ? (
            <span className="flex size-9 items-center justify-center overflow-hidden rounded-lg bg-white border border-black/10 shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={current.logoUrl}
                alt={`${current.label} logo`}
                className="size-full object-contain p-0.5"
              />
            </span>
          ) : (
            <Logo size={36} />
          )}
          <span className="text-2xl font-semibold text-foreground">
            {current.id !== "default" ? current.label : "lyzr"}
          </span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">Welcome, <span className="text-primary">{current.welcomeMessage || "Consultant"}</span></h1>
        <p className="text-sm text-muted-foreground mt-2">Live Nation Tour-Planning AgenticOS — Intelligent commercial intelligence</p>
        <SearchBar query={query} onChange={setQuery} onSubmit={() => { if (query.trim()) router.push(`/console?q=${encodeURIComponent(query.trim())}`); }} suggestedActions={SUGGESTED_ACTIONS} />
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        {/* Left Column: Market Insights (3 Columns wide) */}
        <div className="md:col-span-3 space-y-2.5">
          <div className="flex items-center gap-1.5 mb-1.5 select-none">
            <Info className="w-3.5 h-3.5 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">Market Insights</h2>
            <span className="text-[9px] font-medium bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">{INSIGHTS.length}</span>
          </div>
          <div className="flex flex-col gap-2">
            <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-2">
              {displayed.map((insight, idx) => (
                <div key={insight.id} className="glass-card rounded-xl border border-border/40 p-1">
                  <InsightRow insight={insight} index={idx} />
                </div>
              ))}
            </motion.div>
          </div>
        </div>

        {/* Right Column: Active Engagements (2 Columns wide) */}
        <div className="md:col-span-2 space-y-2.5">
          <h2 className="text-sm font-semibold flex items-center gap-1.5 text-foreground select-none">
            <Briefcase className="w-3.5 h-3.5 text-primary" />
            Active Engagements
            <span className="text-[9px] font-medium bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">{ENGAGEMENTS.length}</span>
          </h2>
          <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-2">
            {ENGAGEMENTS.map((e) => <EngagementCard key={e.id} engagement={e} onClick={() => router.push(e.client === "Bad Bunny" ? "/pipeline" : "/console")} />)}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
