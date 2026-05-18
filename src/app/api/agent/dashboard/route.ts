import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    metrics: [
      { id: "m1", label: "Active Engagements", value: "12", change: "+3", changeType: "positive", trend: "up", detail: "vs last quarter" },
      { id: "m2", label: "Avg. Completion", value: "68%", change: "+5%", changeType: "positive", trend: "up", detail: "across all clients" },
      { id: "m3", label: "Insights Generated", value: "247", change: "+42", changeType: "positive", trend: "up", detail: "this month" },
      { id: "m4", label: "Pending Actions", value: "9", change: "-2", changeType: "positive", trend: "down", detail: "needs review" },
    ],
    insights: [
      { id: "i1", severity: "critical", headline: "HDHP Adoption Lagging", summary: "Only 28% of Meridian employees enrolled in HDHP vs 45% industry benchmark.", category: "benefits", actionLabel: "Review Policy" },
      { id: "i2", severity: "warning", headline: "401k Match Below Market", summary: "TechCorp 3% match is below the 4.5% tech sector median — retention risk.", category: "retirement", actionLabel: "Benchmark Now" },
      { id: "i3", severity: "positive", headline: "Pacific Dental Coverage Strong", summary: "Pacific Foods dental plan ranks in top quartile for food & beverage peers.", category: "dental" },
      { id: "i4", severity: "info", headline: "Parental Leave Trend Emerging", summary: "Cross-industry data shows 18-week paid leave becoming standard for tech roles.", category: "leave", actionLabel: "Investigate" },
    ],
  });
}
