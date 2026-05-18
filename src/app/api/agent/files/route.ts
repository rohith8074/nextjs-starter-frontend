import { NextRequest, NextResponse } from "next/server";

const FILE_STUBS: Record<string, string> = {
  "knowledge/docs/wtw-overview.md": `# WTW Advisory Overview

Willis Towers Watson is a leading global advisory and solutions company that helps clients turn risk into a path for growth.

## Total Rewards Practice
Our Total Rewards practice helps organizations design, manage, and communicate their compensation and benefits programs to attract, retain, and engage talent.

## Key Service Areas
- Benefits strategy and plan design
- Compensation benchmarking
- Employee engagement surveys
- Retirement plan consulting`,

  "knowledge/docs/industry-benchmarks.md": `# Industry Benchmarks 2024

## Manufacturing Sector Medians

| Benefit | Median | 25th Pct | 75th Pct |
|---------|--------|----------|----------|
| Medical Employee Premium | $170/mo | $145/mo | $210/mo |
| 401(k) Match | 4.5% | 3.0% | 6.0% |
| PTO Days | 17 | 15 | 21 |
| Parental Leave | 8 weeks | 6 weeks | 12 weeks |

## Technology Sector Medians

| Benefit | Median | 25th Pct | 75th Pct |
|---------|--------|----------|----------|
| Medical Employee Premium | $155/mo | $120/mo | $190/mo |
| 401(k) Match | 5.0% | 4.0% | 6.5% |
| PTO Days | 20 | 18 | 25 |
| Parental Leave | 16 weeks | 12 weeks | 20 weeks |`,

  "workspace/meridian-manufacturing/engagement-brief.md": `# Meridian Manufacturing — Engagement Brief

**Client:** Meridian Manufacturing Inc.
**Engagement Type:** Total Rewards Review
**Start Date:** March 2024
**Lead Consultant:** Sarah Chen

## Objectives
1. Assess current total rewards competitiveness vs manufacturing peers
2. Identify gaps driving 18% voluntary turnover (above 12% industry median)
3. Design cost-neutral rebalancing strategy

## Workforce Profile
- 4,200 employees across 6 manufacturing facilities
- Mix: 60% hourly production, 30% salaried exempt, 10% management
- Avg. age: 41 | Avg. tenure: 7 years`,

  "workspace/meridian-manufacturing/policy-assessment.md": `# Meridian Manufacturing — Policy Assessment

## Executive Summary
Meridian's benefit program shows moderate competitiveness overall, with notable gaps in HDHP adoption, parental leave, and retirement match.

## Medical Coverage
- **Plans Offered:** PPO (80% enrolled), HDHP+HSA (20% enrolled)
- **Market Position:** Below median — HDHP adoption 20pp below peers
- **Gap Severity:** Moderate

## Retirement
- **Current Match:** 100% up to 4% (vests 3-year cliff)
- **Market Position:** Below median (4.5% manufacturing median)
- **Gap Severity:** Moderate`,
};

export async function GET(req: NextRequest) {
  const path = req.nextUrl.searchParams.get("path") || "";
  const content = FILE_STUBS[path] || `# ${path.split("/").pop() || "File"}\n\nFile preview not available in starter mode. Connect your knowledge base to view full content.`;
  return NextResponse.json({ content });
}
