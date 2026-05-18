import { NextRequest } from "next/server";

export async function POST(req: NextRequest) {
  const { messages } = await req.json();
  const lastMessage = messages?.[messages.length - 1]?.content || "";

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: object) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };

      send("phase", { phase: 1, name: "Context Loading", description: "Loading agent context and skills" });
      await delay(200);
      send("skill_loading", { skill: "survey-designer", action: "Loading Survey Designer skill", isPrimary: true, steps: ["Analyze client context", "Generate survey questions", "Format output"] });
      await delay(200);
      send("skill_loading", { skill: "policy-analyzer", action: "Loading Policy Analyzer skill", isPrimary: false });
      await delay(200);
      send("phase", { phase: 2, name: "Processing Request", description: "Analyzing your query" });
      await delay(300);
      send("llm_start", { action: "Generating response..." });
      await delay(400);

      const response = generateResponse(lastMessage);
      for (const chunk of response) {
        send("delta", { text: chunk });
        await delay(30);
      }

      send("done", {});
      controller.close();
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

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function generateResponse(query: string): string[] {
  const lower = query.toLowerCase();

  if (lower.includes("meridian") || lower.includes("status")) {
    return chunk(`## Meridian Manufacturing — Engagement Status

**Current Progress:**

| Workstream | Status | Completion |
|------------|--------|-----------|
| Employee Survey | ✅ Complete | 100% |
| Policy Analysis | ✅ Complete | 100% |
| Competitive Benchmarking | ⏳ Pending | 0% |
| Synthesis & Recommendations | ⏳ Pending | 0% |

**Next Recommended Action:** Run competitive benchmarking against Parker Hannifin, Emerson Electric, and Honeywell to complete the market positioning analysis.

**Key Findings So Far:**
- HDHP adoption at 28% vs 45% industry benchmark — significant gap
- 401(k) match at 4% — slightly below 4.5% manufacturing median
- Dental and vision coverage rated strong by employees`);
  }

  if (lower.includes("benchmark") || lower.includes("competitive")) {
    return chunk(`## Competitive Benchmarking Analysis

**Meridian vs Manufacturing Peers**

| Benefit | Meridian | Parker Hannifin | Emerson Electric | Industry Median |
|---------|----------|-----------------|------------------|-----------------|
| Medical Premium | $180/mo | $165/mo | $155/mo | $170/mo |
| 401(k) Match | 4.0% | 5.0% | 4.5% | 4.5% |
| PTO (Days) | 15 | 18 | 20 | 17 |
| Parental Leave | 6 wks | 12 wks | 8 wks | 8 wks |
| HDHP Option | Yes | Yes | Yes | 85% offer |

**Market Position:** Meridian is **below market** on 3 of 5 key benefit categories. Parental leave represents the largest competitive gap.`);
  }

  if (lower.includes("survey") || lower.includes("design")) {
    return chunk(`## Employee Benefits Survey — Meridian Manufacturing

**Survey Framework (15 Questions)**

**Section 1: Awareness & Enrollment** *(5 questions)*
1. How well do you understand the health insurance options available to you? *(1–5 Likert)*
2. Which health plan are you currently enrolled in? *(Multiple choice)*
3. Did you feel you had enough information to make an informed enrollment decision? *(Yes/No/Somewhat)*

**Section 2: Satisfaction** *(5 questions)*
4. Rate your overall satisfaction with your current health plan. *(1–5 Likert)*
5. How satisfied are you with your dental and vision coverage? *(1–5 Likert)*

**Section 3: Gaps & Priorities** *(5 questions)*
6. Which benefit improvement would most impact your decision to stay at Meridian? *(Rank top 3)*

*Survey ready for distribution via HR portal or Gmail integration.*`);
  }

  return chunk(`I can help you with the Meridian Manufacturing engagement. Here are some things I can do:

- **Design an employee benefits survey** tailored to manufacturing workforce demographics
- **Analyze benefit policies** for compliance gaps and market competitiveness
- **Run competitive benchmarking** against Parker Hannifin, Emerson, and other manufacturing peers
- **Synthesize a recommendation report** combining all workstream findings

What would you like to work on?`);
}

function chunk(text: string): string[] {
  const words = text.split(" ");
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += 3) {
    chunks.push(words.slice(i, i + 3).join(" ") + (i + 3 < words.length ? " " : ""));
  }
  return chunks;
}
