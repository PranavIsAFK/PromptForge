import { NextRequest, NextResponse } from "next/server";
import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

type Answer = { question: string; answer: string };

function buildContext(idea: string, answers: Answer[]): string {
  const qa = answers
    .map((a) => `Q: ${a.question}\nA: ${a.answer}`)
    .join("\n\n");
  return `App idea: ${idea}\n\nUser answers:\n${qa}`;
}

const sectionPrompts: Record<string, string> = {
  prompt: `You are a senior developer writing a complete AI coding prompt for a beginner.
Generate a COMPLETE, STRUCTURED prompt they can paste directly into Claude Code, Lovable, or Bolt.

The prompt MUST include all of these sections clearly labeled:
- App Name & Description
- Target User
- Core MVP Features (max 4 features, no scope creep)
- Recommended Tech Stack with brief reason for each choice
- Suggested Folder Structure
- Security Requirements (ALWAYS include ALL of these):
  * All API keys must go in .env files, never hardcoded
  * Auth implementation details (if user said they need auth)
  * Input validation required on all forms
  * Rate limiting on all API routes
  * No sensitive data in frontend code ever
  * Payment handling via Razorpay or Stripe webhooks (if applicable)
  * Frontend to backend connection explained clearly
- Explicit instruction: "Follow security best practices throughout"

Write it exactly as a senior developer would write it — detailed, specific, actionable.
India-first: prefer Razorpay over Stripe, suggest Vercel free tier.
Return ONLY the prompt text, no preamble.`,

  stack: `You are explaining a tech stack to a CS student who has never deployed an app before.
Write ONE short paragraph per major technology in the recommended stack.
Each paragraph must answer: "What is it?" and "Why did we choose it for this specific app?" in plain English with ZERO jargon.
Example format:
**Next.js** — Next.js handles both your frontend and backend in one project, which means you don't have to set up two separate servers. It also deploys to Vercel in one click which saves you hours of configuration.

Be specific to their app, not generic. Return only the stack explanation, no intro or conclusion.`,

  apis: `You are advising a beginner developer on what external APIs they need.
List EVERY API this specific app requires. For each API provide:
- **API Name**
- What it does (one plain English sentence, no jargon)
- Free tier: Yes/No and the limit
- Sign up: [link text only, e.g. "console.cloud.google.com"]
- Where it goes in the app: one sentence

If the app needs no external APIs, say "This app can be built without any external APIs."
Prefer free APIs. India-first: Razorpay over Stripe, use free tiers.
Return only the API list, no preamble.`,

  mistakes: `You are a senior developer who has built many apps like this one.
List exactly 6 SPECIFIC mistakes beginners make when building THIS TYPE of app — not generic advice.
Each mistake must:
- Be specific to this app type (not "don't forget error handling" — that's generic)
- Include a concrete example of what the mistake looks like
- Include the fix in one sentence

Format each as:
**Mistake N: [Title]**
[What beginners do wrong and what goes wrong because of it. One concrete example. The fix.]

Return only the 6 mistakes, no intro or conclusion.`,

  deploy: `You are writing a deployment guide for someone who has NEVER deployed an app before. Assume zero knowledge.
Write a numbered step-by-step guide covering:
1. Push code to GitHub
2. Deploy frontend to Vercel (with exact button-click instructions)
3. Set up environment variables in Vercel dashboard
4. Deploy backend to Railway or Render if the app needs one
5. Connect a custom domain (optional step)

Every step must be written so clearly that someone who has only used Google Docs could follow it.
No assumed knowledge. Explain every term.
Return only the deployment guide, no preamble.`,

  business: `You are a startup advisor giving a beginner founder their first business brief.
Cover all of these sections:
**Target Audience** — Be specific. Not "people who want X" but "college students aged 18-22 in tier-1 Indian cities who..."
**Top 3 Competitors** — Name real competitors. One sentence on how this app is different from each.
**Where to Find First Users** — Specific communities, college WhatsApp groups, Reddit threads, Discord servers, Instagram pages, LinkedIn groups. Be concrete.
**Who to Contact First** — Specific types of influencers, community managers, professors, college clubs. Real suggestions.
**Week 1 After Launch** — A simple 5-point action plan for the first week. What to do, where to post, who to DM.
**Revenue Model** — If applicable, suggest the simplest monetization approach for this type of app.

India-first: think about Indian students, Devfolio, college festivals, tier-1 and tier-2 cities.
Return only the brief, no preamble.`,

  communities: `You are helping a student developer find their first 100 users.
List ACTUAL, SPECIFIC resources — not vague suggestions. Include:

**Subreddits** (list 4-6 relevant ones with r/ prefix)
**Discord Servers** (list 3-5 actual server names or invite sources)
**Indian Communities** — Devfolio, relevant college fest pages, LinkedIn groups, Telegram/WhatsApp group types to search for
**Where to Post for Feedback** — Product Hunt (how to launch), Peerlist, specific subreddits for feedback
**Beta User Sources** — Specific forums, communities, or outreach strategies for their exact app type

Be specific to their app domain. A food app gets different communities than a finance app.
Return only the community list, no preamble.`,
};

export async function POST(req: NextRequest) {
  const { idea, answers, section } = await req.json();

  if (!idea || !answers || !section) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const systemPrompt = sectionPrompts[section];
  if (!systemPrompt) {
    return NextResponse.json({ error: "Unknown section" }, { status: 400 });
  }

  const context = buildContext(idea, answers as Answer[]);

  const completion = await groq.chat.completions.create({
    model: "llama-3.1-8b-instant",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: context },
    ],
    temperature: 0.5,
    max_tokens: 900,
  });

  const content = completion.choices[0]?.message?.content ?? "";
  return NextResponse.json({ content });
}
