/**
 * GET /api/skills/config
 * Returns { [skillSlug]: agentId } mapping from .env.local.
 * Falls back: each skill tries its own env var first, then a shared fallback.
 * Never exposes the API key.
 */
import { NextResponse } from "next/server";

const p = process.env.Lyzr_product_Agent_ID ?? "";
const s = process.env.Lyzr_sales_Agent_ID   ?? "";
const t = process.env.LYZR_Skills_Test_Agent_ID ?? "";

export async function GET() {
  return NextResponse.json({
    "survey-designer":         process.env.Lyzr_survey_Agent_ID       ?? p,
    "policy-analyzer":         process.env.Lyzr_policy_Agent_ID       ?? p,
    "competitive-benchmarker": process.env.Lyzr_competitive_Agent_ID  ?? s,
    "synthesis-recommender":   process.env.Lyzr_synthesis_Agent_ID    ?? p,
    "linkedin":                process.env.Lyzr_linkedin_Agent_ID      ?? t,
    "resume":                  process.env.Lyzr_resume_Agent_ID        ?? t,
  });
}
