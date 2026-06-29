"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

const TOTAL_QUESTIONS = 6;

type QuestionData = {
  question: string;
  type: "mcq" | "text";
  options?: string[];
};

type Answer = {
  question: string;
  answer: string;
};

type Step = "idea" | "conversation";

const TIPS = [
  {
    emoji: "🎯",
    headline: "76% of products fail because they built for \"everyone\".",
    insight: "Be ruthlessly specific. A laser beats a flashlight. The narrower your user, the sharper your product — and the sharper your AI output.",
    tag: "Target User",
    accent: "border-blue-200 bg-blue-50",
    tagStyle: "bg-blue-100 text-blue-700",
  },
  {
    emoji: "⚡",
    headline: "Instagram launched iOS only. WhatsApp too.",
    insight: "The best apps picked ONE platform, nailed it, then expanded. Trying to ship web + mobile + desktop at once is how MVPs die.",
    tag: "Platform",
    accent: "border-violet-200 bg-violet-50",
    tagStyle: "bg-violet-100 text-violet-700",
  },
  {
    emoji: "🔐",
    headline: "Auth is the #1 place developers accidentally leak user data.",
    insight: "Never roll your own. Firebase Auth, Supabase, or Clerk do it in 30 mins — battle-tested, free tier, handles hashing and OAuth automatically.",
    tag: "Security",
    accent: "border-orange-200 bg-orange-50",
    tagStyle: "bg-orange-100 text-orange-700",
  },
  {
    emoji: "💳",
    headline: "UPI handles 40% of all digital payments in India.",
    insight: "Your users already have it installed. Razorpay supports UPI, cards, wallets and net banking in ONE SDK. For India, Razorpay > Stripe — always.",
    tag: "Payments",
    accent: "border-emerald-200 bg-emerald-50",
    tagStyle: "bg-emerald-100 text-emerald-700",
  },
  {
    emoji: "🗄️",
    headline: "Most MVPs don't need MongoDB.",
    insight: "Supabase (PostgreSQL) handles 100k users on the free tier with a UI, auth, and storage built in. Pick boring tech. Ship in half the time.",
    tag: "Database",
    accent: "border-sky-200 bg-sky-50",
    tagStyle: "bg-sky-100 text-sky-700",
  },
  {
    emoji: "🚀",
    headline: "Uber's MVP was literally one button.",
    insight: "Tap → car arrives. No scheduling, no pool, no UberEats. They proved ONE thing worked. What's the single feature that proves YOUR idea is real?",
    tag: "MVP Law",
    accent: "border-pink-200 bg-pink-50",
    tagStyle: "bg-pink-100 text-pink-700",
  },
];

function TipCard({ index }: { index: number }) {
  const tip = TIPS[index % TIPS.length];
  return (
    <div className={`rounded-2xl border p-5 fade-in ${tip.accent}`}>
      <div className="flex items-center gap-2 mb-4">
        <span className="text-xl leading-none">{tip.emoji}</span>
        <span className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full ${tip.tagStyle}`}>
          {tip.tag}
        </span>
      </div>
      <p className="text-sm font-bold text-gray-900 leading-snug mb-3">
        {tip.headline}
      </p>
      <p className="text-xs text-gray-600 leading-relaxed border-t border-gray-200 pt-3">
        {tip.insight}
      </p>
    </div>
  );
}

export default function BuildPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("idea");
  const [idea, setIdea] = useState("");
  const [ideaError, setIdeaError] = useState("");

  const [questionIndex, setQuestionIndex] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState<QuestionData | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [fadeKey, setFadeKey] = useState(0);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const answerInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (step === "idea" && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [step]);

  useEffect(() => {
    if (step === "conversation" && currentQuestion?.type === "text" && answerInputRef.current) {
      answerInputRef.current.focus();
    }
  }, [currentQuestion, step]);

  async function fetchQuestion(index: number, prevAnswers: Answer[]) {
    setLoading(true);
    setCurrentAnswer("");
    try {
      const res = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea, previousAnswers: prevAnswers, questionIndex: index }),
      });
      if (!res.ok) throw new Error("Failed to fetch question");
      const data: QuestionData = await res.json();
      setFadeKey((k) => k + 1);
      setCurrentQuestion(data);
    } catch {
      setCurrentQuestion({
        question: "What is the single most important feature your app must have to be useful?",
        type: "text",
      });
    } finally {
      setLoading(false);
    }
  }

  function handleIdeaSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = idea.trim();
    if (trimmed.length < 10) {
      setIdeaError("Please describe your idea in at least a few words.");
      return;
    }
    setIdeaError("");
    setStep("conversation");
    fetchQuestion(0, []);
  }

  function handleAnswerSubmit() {
    if (!currentAnswer.trim()) return;
    const newAnswer: Answer = {
      question: currentQuestion!.question,
      answer: currentAnswer.trim(),
    };
    const updatedAnswers = [...answers, newAnswer];
    setAnswers(updatedAnswers);
    const nextIndex = questionIndex + 1;
    if (nextIndex >= TOTAL_QUESTIONS) {
      const params = new URLSearchParams({
        idea,
        answers: JSON.stringify(updatedAnswers),
      });
      router.push(`/output?${params.toString()}`);
      return;
    }
    setQuestionIndex(nextIndex);
    fetchQuestion(nextIndex, updatedAnswers);
  }

  function handleMcqSelect(option: string) {
    setCurrentAnswer(option);
  }

  function handleBack() {
    if (questionIndex === 0) {
      setStep("idea");
      setCurrentQuestion(null);
      setAnswers([]);
      setQuestionIndex(0);
      return;
    }
    const prevIndex = questionIndex - 1;
    const prevAnswers = answers.slice(0, prevIndex);
    setAnswers(prevAnswers);
    setQuestionIndex(prevIndex);
    setFadeKey((k) => k + 1);
    setCurrentQuestion({ question: answers[prevIndex].question, type: "text" });
    setCurrentAnswer(answers[prevIndex].answer);
  }

  // ── Idea input step ──────────────────────────────────────
  if (step === "idea") {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center px-6">
        <div className="w-full max-w-xl fade-in">
          <form onSubmit={handleIdeaSubmit} className="flex flex-col gap-4">
            <label className="sr-only" htmlFor="idea-input">
              Describe your app idea
            </label>
            <textarea
              ref={textareaRef}
              id="idea-input"
              rows={3}
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              placeholder="Describe your app idea in one sentence"
              className="w-full resize-none text-lg text-gray-900 placeholder-gray-400 border border-gray-200 rounded-xl px-5 py-4 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleIdeaSubmit(e as unknown as React.FormEvent);
                }
              }}
            />
            {ideaError && <p className="text-sm text-red-500">{ideaError}</p>}
            <button
              type="submit"
              className="self-end bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-6 py-2.5 rounded-lg transition-colors duration-150"
            >
              Continue →
            </button>
          </form>
        </div>
      </main>
    );
  }

  // ── Conversation step ────────────────────────────────────
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 py-16">
      <div className="w-full max-w-4xl">

        {/* Progress bar */}
        <div className="mb-10">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-400">
              Question {questionIndex + 1} of {TOTAL_QUESTIONS}
            </span>
            <button
              onClick={handleBack}
              className="text-sm text-gray-400 hover:text-gray-700 transition-colors"
            >
              ← Back
            </button>
          </div>
          <div className="h-1 w-full bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-1 bg-blue-500 rounded-full transition-all duration-300"
              style={{ width: `${((questionIndex + 1) / TOTAL_QUESTIONS) * 100}%` }}
            />
          </div>
        </div>

        {/* Two-column layout: question + tip */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-8 items-start">

          {/* Question column */}
          <div>
            {loading ? (
              <div className="flex flex-col gap-4 fade-in">
                <div className="h-7 bg-gray-100 rounded-lg w-3/4 animate-pulse" />
                <div className="h-5 bg-gray-100 rounded-lg w-1/2 animate-pulse" />
                <div className="h-32 bg-gray-100 rounded-xl animate-pulse" />
              </div>
            ) : currentQuestion ? (
              <div key={fadeKey} className="fade-in flex flex-col gap-6">
                <h2 className="text-xl sm:text-2xl font-medium text-gray-900 leading-snug">
                  {currentQuestion.question}
                </h2>

                {currentQuestion.type === "mcq" && currentQuestion.options ? (
                  <div className="flex flex-col gap-3">
                    {currentQuestion.options.map((option) => (
                      <button
                        key={option}
                        onClick={() => handleMcqSelect(option)}
                        className={`w-full text-left px-5 py-3.5 rounded-xl border text-sm font-medium transition-all duration-150 ${
                          currentAnswer === option
                            ? "border-blue-500 bg-blue-50 text-blue-700"
                            : "border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50"
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                ) : (
                  <textarea
                    ref={answerInputRef}
                    rows={3}
                    value={currentAnswer}
                    onChange={(e) => setCurrentAnswer(e.target.value)}
                    placeholder="Type your answer…"
                    className="w-full resize-none text-base text-gray-900 placeholder-gray-400 border border-gray-200 rounded-xl px-5 py-4 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleAnswerSubmit();
                      }
                    }}
                  />
                )}

                <div className="flex justify-end">
                  <button
                    onClick={handleAnswerSubmit}
                    disabled={!currentAnswer.trim()}
                    className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed text-white text-sm font-medium px-6 py-2.5 rounded-lg transition-colors duration-150"
                  >
                    {questionIndex + 1 === TOTAL_QUESTIONS ? "Generate →" : "Next →"}
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          {/* Tip column */}
          {!loading && currentQuestion && (
            <TipCard index={questionIndex} />
          )}
        </div>
      </div>
    </main>
  );
}
