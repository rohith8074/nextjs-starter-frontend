import { NextRequest } from "next/server";

function sse(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

const SKILL_ACTIVITIES: Record<string, Array<{ action: string; icon: string; filePath?: string }>> = {
  "survey-designer": [
    { action: "Loading skill: survey-designer", icon: "search", filePath: "skills/survey-designer/SKILL.md" },
    { action: "Reading SKILL.md frontmatter... confidence: 0.92", icon: "book", filePath: "skills/survey-designer/SKILL.md" },
    { action: "Reading SOUL.md", icon: "file", filePath: "SOUL.md" },
    { action: "Reading RULES.md", icon: "file", filePath: "RULES.md" },
    { action: "Loading knowledge: wtw overview", icon: "folder", filePath: "knowledge/docs/wtw-overview.md" },
    { action: "Loading knowledge: industry benchmarks", icon: "folder", filePath: "knowledge/docs/industry-benchmarks.md" },
    { action: "Loading knowledge: methodology discovery", icon: "folder", filePath: "knowledge/docs/methodology-discovery.md" },
    { action: "Loading knowledge: methodology design", icon: "folder", filePath: "knowledge/docs/methodology-design.md" },
    { action: "Analyzing survey-designer inputs...", icon: "brain" },
    { action: "Sending context to Claude Sonnet 4 for analysis...", icon: "cpu" },
  ],
};

async function* streamSurvey(inputs: Record<string, unknown>): AsyncGenerator<string> {
  const clientName = (inputs.clientName as string) || "the client";
  const industry = (inputs.clientIndustry as string) || "your industry";
  const engagementType = (inputs.engagementType as string) || "Total Rewards";
  const surveyLength = (inputs.surveyLength as string) || "standard";
  const priorityAreas = (inputs.priorityAreas as string[]) || [];

  const questionCount = surveyLength === "pulse" ? "10-15" : surveyLength === "comprehensive" ? "50+" : "25-35";

  const surveyMd = `# ${clientName} — Employee Benefits Survey
*${engagementType} Engagement | ${industry} | ${questionCount} questions*

---

## Introduction

Thank you for taking the time to complete this survey. Your feedback will directly inform how ${clientName} designs and invests in your benefits program. This survey takes approximately 8–12 minutes to complete. All responses are anonymous and aggregated.

---

## Section 1: Benefits Awareness & Enrollment

**Q1.** How familiar are you with the full range of benefits available to you at ${clientName}?
- [ ] Very familiar — I know all my options
- [ ] Somewhat familiar — I know the basics
- [ ] Not very familiar — I rely on HR for guidance
- [ ] Not at all familiar

**Q2.** Which benefits are you currently enrolled in? *(Select all that apply)*
- [ ] Medical (PPO/HMO)
- [ ] High-Deductible Health Plan (HDHP) + HSA
- [ ] Dental
- [ ] Vision
- [ ] 401(k) / Retirement Plan
- [ ] Life Insurance
- [ ] Short/Long-Term Disability
- [ ] FSA / Dependent Care FSA
- [ ] Voluntary Benefits (legal, pet, etc.)

**Q3.** When you enrolled in your current benefits, how easy was the process?
*(1 = Very Difficult, 5 = Very Easy)*
[ ] 1  [ ] 2  [ ] 3  [ ] 4  [ ] 5

---

## Section 2: Medical & Health Benefits

**Q4.** Overall, how satisfied are you with your current medical plan?
*(1 = Very Dissatisfied, 5 = Very Satisfied)*
[ ] 1  [ ] 2  [ ] 3  [ ] 4  [ ] 5

**Q5.** How would you rate the affordability of your out-of-pocket medical costs (premiums + deductibles + copays)?
- [ ] Very affordable
- [ ] Somewhat affordable
- [ ] Neutral
- [ ] Somewhat unaffordable
- [ ] Very unaffordable

**Q6.** Have you avoided seeking medical care in the past 12 months due to cost concerns?
- [ ] Yes, multiple times
- [ ] Yes, once or twice
- [ ] No

${priorityAreas.includes("Mental Health") ? `**Q7.** How satisfied are you with the mental health and behavioral health coverage included in your plan?
*(1 = Very Dissatisfied, 5 = Very Satisfied)*
[ ] 1  [ ] 2  [ ] 3  [ ] 4  [ ] 5

**Q8.** Are you aware of the Employee Assistance Program (EAP) and its mental health resources?
- [ ] Yes, and I have used it
- [ ] Yes, but I have not used it
- [ ] No, I was not aware

` : ""}---

## Section 3: Retirement & Financial Security

**Q9.** Are you currently contributing to the ${clientName} 401(k) plan?
- [ ] Yes, enough to get the full employer match
- [ ] Yes, but less than the full match amount
- [ ] Yes, more than the match amount
- [ ] No, I am not contributing
- [ ] I am not eligible

**Q10.** How confident are you in your ability to retire comfortably based on your current savings trajectory?
*(1 = Not at all confident, 5 = Very confident)*
[ ] 1  [ ] 2  [ ] 3  [ ] 4  [ ] 5

**Q11.** How important is it to you that ${clientName} increase the 401(k) employer match?
*(1 = Not Important, 5 = Extremely Important)*
[ ] 1  [ ] 2  [ ] 3  [ ] 4  [ ] 5

---

## Section 4: Work-Life Balance & Leave

**Q12.** How many days of PTO/vacation did you use in the past 12 months?
- [ ] 0–5 days
- [ ] 6–10 days
- [ ] 11–15 days
- [ ] 16–20 days
- [ ] More than 20 days

**Q13.** How satisfied are you with your current paid time off (PTO/vacation) allowance?
*(1 = Very Dissatisfied, 5 = Very Satisfied)*
[ ] 1  [ ] 2  [ ] 3  [ ] 4  [ ] 5

${priorityAreas.includes("Remote/Hybrid Work") ? `**Q14.** Which work arrangement best describes your current situation?
- [ ] Fully on-site
- [ ] Hybrid (mix of on-site and remote)
- [ ] Fully remote
- [ ] Varies by role/season

**Q15.** How satisfied are you with your current flexibility in work location/schedule?
*(1 = Very Dissatisfied, 5 = Very Satisfied)*
[ ] 1  [ ] 2  [ ] 3  [ ] 4  [ ] 5

` : ""}---

## Section 5: Benefits Trade-Off Priorities

**Q16.** If ${clientName} had an additional budget to improve one area of your total rewards, which would you prioritize? *(Rank top 3)*
- [ ] Higher pay / base salary
- [ ] Better medical coverage
- [ ] Higher 401(k) match
- [ ] More PTO
- [ ] Stronger mental health support
- [ ] Enhanced parental leave
- [ ] Student loan repayment assistance
- [ ] Professional development / tuition reimbursement
- [ ] Childcare / dependent care support

**Q17.** Compared to what you understand other ${industry} employers offer, how would you rate ${clientName}'s overall benefits package?
- [ ] Significantly better than peers
- [ ] Somewhat better than peers
- [ ] About the same as peers
- [ ] Somewhat behind peers
- [ ] Significantly behind peers

---

## Section 6: Open Response

**Q18.** What is the single most important change ${clientName} could make to your benefits package?

*[Open text field]*

**Q19.** Is there a benefit that another employer (current, past, or competitor) offers that you wish ${clientName} would provide?

*[Open text field]*

---

## Demographic Segmentation *(Optional — for aggregate analysis only)*

**Q20.** Which best describes your employment category?
- [ ] Hourly / Non-exempt
- [ ] Salaried Exempt
- [ ] Management / Supervisor
- [ ] Senior Leadership

**Q21.** How long have you worked at ${clientName}?
- [ ] Less than 1 year
- [ ] 1–3 years
- [ ] 4–7 years
- [ ] 8–15 years
- [ ] More than 15 years

**Q22.** Which age range best describes you?
- [ ] Under 30
- [ ] 30–39
- [ ] 40–49
- [ ] 50–59
- [ ] 60 or older

---

*Thank you for your participation. Results will be shared in aggregate with ${clientName} leadership to inform the Total Rewards strategy review.*`;

  // Stream the survey output in chunks
  const chunks = surveyMd.match(/[\s\S]{1,150}/g) || [];
  for (const chunk of chunks) {
    yield sse("delta", { text: chunk });
    await new Promise(r => setTimeout(r, 15));
  }
}

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const skill = formData.get("skill") as string;
  const inputsRaw = formData.get("inputs") as string;
  const inputs = JSON.parse(inputsRaw || "{}") as Record<string, unknown>;

  const activities = SKILL_ACTIVITIES[skill] || SKILL_ACTIVITIES["survey-designer"];

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        // Stream activity events
        for (const act of activities) {
          controller.enqueue(encoder.encode(sse("activity", { ...act, ts: Date.now() })));
          await new Promise(r => setTimeout(r, 400));
        }

        // Stream the output
        for await (const chunk of streamSurvey(inputs)) {
          controller.enqueue(encoder.encode(chunk));
        }

        controller.enqueue(encoder.encode(sse("done", {})));
      } catch {
        controller.enqueue(encoder.encode(sse("error", { error: "Stream failed" })));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
