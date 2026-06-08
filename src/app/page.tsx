"use client";

import { useState, useEffect } from "react";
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

export default function Dashboard() {
  const router = useRouter();
  const { current } = useTheme();
  const [query, setQuery] = useState("");

  const [insights,         setInsights]         = useState<DashboardInsight[]>([]);
  const [engagements,      setEngagements]      = useState<EngagementData[]>([]);
  const [suggestedActions, setSuggestedActions] = useState<SuggestedAction[]>([]);
  const [loading,          setLoading]          = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then(r => r.json())
      .then(data => {
        if (data.insights)         setInsights(data.insights);
        if (data.engagements)      setEngagements(data.engagements);
        if (data.suggestedActions) setSuggestedActions(data.suggestedActions);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="px-4 py-5 sm:px-6 max-w-[1050px] mx-auto space-y-8">

      {/* ── Hero / search ─────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center text-center min-h-[calc(100vh-12.5rem)]"
      >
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

        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
          Welcome, <span className="text-primary">{current.welcomeMessage || "Consultant"}</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-2">
          Prophet ICP · AI-powered market intelligence and signal detection
        </p>



        <SearchBar
          query={query}
          onChange={setQuery}
          onSubmit={() => {
            if (query.trim()) router.push(`/console?q=${encodeURIComponent(query.trim())}`);
          }}
          suggestedActions={suggestedActions}
        />
      </motion.div>

      {/* ── Insights + Engagements grid ───────────────────────────────────── */}
      {!loading && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">

          {/* Left: Market Insights */}
          <div className="md:col-span-3 space-y-2.5">
            <div className="flex items-center gap-1.5 mb-1.5 select-none">
              <Info className="w-3.5 h-3.5 text-primary" />
              <h2 className="text-sm font-semibold text-foreground">Signal Insights</h2>
            </div>
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="show"
              className="space-y-2"
            >
              {insights.map((insight, idx) => (
                <div key={insight.id} className="glass-card rounded-xl border border-border/40 p-1">
                  <InsightRow insight={insight} index={idx} />
                </div>
              ))}
              {insights.length === 0 && (
                <p className="text-xs text-muted-foreground py-4 text-center">
                  No signals detected yet.
                </p>
              )}
            </motion.div>
          </div>

          {/* Right: Recent Engagements */}
          <div className="md:col-span-2 space-y-2.5">
            <h2 className="text-sm font-semibold flex items-center gap-1.5 text-foreground select-none">
              <Briefcase className="w-3.5 h-3.5 text-primary" />
              Recent Engagements
            </h2>
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="show"
              className="space-y-2"
            >
              {engagements.map(e => (
                <EngagementCard
                  key={e.id}
                  engagement={e}
                  onClick={() => router.push("/analytics")}
                />
              ))}
              {engagements.length === 0 && (
                <p className="text-xs text-muted-foreground py-4 text-center">
                  No engagements logged yet.
                </p>
              )}
            </motion.div>
          </div>

        </div>
      )}

    </div>
  );
}
