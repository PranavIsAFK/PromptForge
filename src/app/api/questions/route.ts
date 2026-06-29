import { NextRequest, NextResponse } from "next/server";
import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function POST(req: NextRequest) {
  const { idea, previousAnswers, questionIndex } = await req.json();

  if (!idea || typeof questionIndex !== "number") {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const answeredContext =
    previousAnswers && previousAnswers.length > 0
      ? previousAnswers
          .map(
            (a: { question: string; answer: string }) =>
              `Q: ${a.question}\nA: ${a.answer}`
          )
          .join("\n\n")
      : "None yet.";

  const systemPrompt = `You are a product discovery assistant helping a beginner developer clarify their app idea so we can generate everything they need to build it.

Ask ONE focused question at a time to uncover: target user, platform (web/mobile/both), auth, payments, database, core MVP feature.

Return a JSON object with this exact shape:
- For multiple choice: {"question":"...","type":"mcq","options":["A","B","C"]}
- For open text: {"question":"...","type":"text"}

Rules:
- Use "mcq" for: platform choice, auth needed, payments needed, database needed
- Use "text" for: target user description, core feature description
- Questions must be friendly and jargon-free
- Never repeat a question already answered
- This is question ${questionIndex + 1} of 6`;

  const userMessage = `App idea: ${idea}

Previous answers:
${answeredContext}

Generate question number ${questionIndex + 1}.`;

  const completion = await groq.chat.completions.create({
    model: "llama-3.1-8b-instant",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userMessage },
    ],
    temperature: 0.4,
    max_tokens: 200,
    response_format: { type: "json_object" },
  });

  const raw = completion.choices[0]?.message?.content ?? "";

  let parsed: { question: string; type: string; options?: string[] };
  try {
    parsed = JSON.parse(raw);
  } catch {
    return NextResponse.json(
      { error: "Failed to parse question from AI" },
      { status: 500 }
    );
  }

  return NextResponse.json(parsed);
}
