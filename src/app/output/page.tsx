"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState, useCallback, useRef } from "react";

type Answer = { question: string; answer: string };

function renderInline(line: string): React.ReactNode[] {
  return line.split(/(\*\*[^*]+\*\*)/).map((part, j) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={j} className="font-semibold text-gray-900">{part.slice(2, -2)}</strong>
    ) : (
      <span key={j}>{part}</span>
    )
  );
}

function BodyLines({ lines }: { lines: string[] }) {
  const filtered = lines.filter((l) => l.trim());
  if (!filtered.length) return null;
  return (
    <div className="space-y-2 text-sm text-gray-600 leading-relaxed">
      {filtered.map((line, i) => {
        const t = line.trim();

        // Entry style: **Name** — desc  or  **Name**: desc
        if (/^\*\*[^*]+\*\*\s*[—:\-]/.test(t)) {
          const match = t.match(/^\*\*([^*]+)\*\*\s*[—:\-]\s*(.*)/);
          if (match) {
            return (
              <div key={i} className="flex gap-3 items-start border-b border-gray-100 pb-2 last:border-0 last:pb-0">
                <span className="font-semibold text-gray-800 flex-shrink-0 min-w-[90px] sm:min-w-[120px]">
                  {match[1]}
                </span>
                <span className="text-gray-600">{renderInline(match[2])}</span>
              </div>
            );
          }
        }

        // Bullet
        if (t.startsWith("- ") || t.startsWith("* ")) {
          return (
            <div key={i} className="flex gap-2.5 items-start">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-400 flex-shrink-0" />
              <span>{renderInline(t.slice(2))}</span>
            </div>
          );
        }

        // Numbered item
        const numMatch = t.match(/^(\d+)\.\s+(.*)/);
        if (numMatch) {
          return (
            <div key={i} className="flex gap-3 items-start">
              <span className="text-xs font-bold text-white bg-blue-500 rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5">
                {numMatch[1]}
              </span>
              <span>{renderInline(numMatch[2])}</span>
            </div>
          );
        }

        return <p key={i}>{renderInline(t)}</p>;
      })}
    </div>
  );
}

type Block = { heading: string | null; body: string[] };

function parseBlocks(text: string): Block[] {
  const lines = text.split("\n");
  const blocks: Block[] = [];
  let cur: Block = { heading: null, body: [] };

  for (const line of lines) {
    const t = line.trim();
    // Standalone bold heading: entire line is **text** (possibly with trailing punctuation)
    const isStandaloneHeading = /^\*\*[^*]+\*\*[.:]?\s*$/.test(t);
    // Markdown heading
    const isMdHeading = /^#{1,3}\s/.test(t);

    if (isStandaloneHeading || isMdHeading) {
      if (cur.heading !== null || cur.body.some((l) => l.trim())) {
        blocks.push(cur);
      }
      const heading = t
        .replace(/^\*\*/, "")
        .replace(/\*\*[.:]?\s*$/, "")
        .replace(/^#{1,3}\s+/, "");
      cur = { heading, body: [] };
    } else {
      cur.body.push(line);
    }
  }
  if (cur.heading !== null || cur.body.some((l) => l.trim())) {
    blocks.push(cur);
  }
  return blocks;
}

const BLOCK_ACCENTS = [
  { border: "border-l-blue-400",    label: "text-blue-500"   },
  { border: "border-l-violet-400",  label: "text-violet-500" },
  { border: "border-l-emerald-400", label: "text-emerald-600"},
  { border: "border-l-amber-500",   label: "text-amber-600"  },
  { border: "border-l-pink-400",    label: "text-pink-500"   },
  { border: "border-l-sky-400",     label: "text-sky-500"    },
  { border: "border-l-teal-400",    label: "text-teal-600"   },
];

function FormattedContent({ text }: { text: string }) {
  const blocks = parseBlocks(text);

  return (
    <div className="space-y-3">
      {blocks.map((block, i) => {
        if (block.heading) {
          const accent = BLOCK_ACCENTS[i % BLOCK_ACCENTS.length];
          return (
            <div
              key={i}
              className={`rounded-xl bg-gray-50 border border-gray-100 border-l-4 ${accent.border} pl-4 pr-4 py-4`}
            >
              <p className={`text-[10px] font-bold uppercase tracking-widest mb-3 ${accent.label}`}>
                {block.heading}
              </p>
              <BodyLines lines={block.body} />
            </div>
          );
        }
        return (
          <div key={i}>
            <BodyLines lines={block.body} />
          </div>
        );
      })}
    </div>
  );
}

type SectionResult = {
  key: string;
  title: string;
  content: string;
  icon: React.ReactNode;
  color: string;
};

const SECTIONS = [
  {
    key: "prompt",
    title: "Your Prompt",
    color: "text-blue-600 bg-blue-50 border-blue-100",
    icon: (
      <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
      </svg>
    ),
  },
  {
    key: "stack",
    title: "Why This Stack",
    color: "text-violet-600 bg-violet-50 border-violet-100",
    icon: (
      <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18" />
      </svg>
    ),
  },
  {
    key: "apis",
    title: "APIs You Need",
    color: "text-emerald-600 bg-emerald-50 border-emerald-100",
    icon: (
      <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    key: "mistakes",
    title: "Common Mistakes to Avoid",
    color: "text-orange-600 bg-orange-50 border-orange-100",
    icon: (
      <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    ),
  },
  {
    key: "deploy",
    title: "How to Deploy",
    color: "text-sky-600 bg-sky-50 border-sky-100",
    icon: (
      <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
      </svg>
    ),
  },
  {
    key: "business",
    title: "Business Brief",
    color: "text-pink-600 bg-pink-50 border-pink-100",
    icon: (
      <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    key: "communities",
    title: "Communities & Resources",
    color: "text-teal-600 bg-teal-50 border-teal-100",
    icon: (
      <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
];

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-800 border border-gray-200 hover:border-gray-300 bg-white px-3 py-1.5 rounded-lg transition-all duration-150 flex-shrink-0"
    >
      {copied ? (
        <>
          <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          Copied
        </>
      ) : (
        <>
          <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          {label}
        </>
      )}
    </button>
  );
}

function OutputContent() {
  const params = useSearchParams();
  const router = useRouter();
  const idea = params.get("idea") ?? "";
  const answersRaw = params.get("answers") ?? "[]";

  const [sections, setSections] = useState<SectionResult[]>([]);
  const [progress, setProgress] = useState(0);
  const [generationError, setGenerationError] = useState(false);
  const completedKeys = useRef(new Set<string>());
  const hasStarted = useRef(false);

  const generate = useCallback(async () => {
    let answers: Answer[] = [];
    try {
      answers = JSON.parse(answersRaw);
    } catch {
      answers = [];
    }

    const fetchSection = async (section: typeof SECTIONS[number]) => {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const res = await fetch("/api/generate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ idea, answers, section: section.key }),
          });
          if (!res.ok) {
            if (attempt === 0) {
              await new Promise((r) => setTimeout(r, 5000));
              continue;
            }
            throw new Error(`HTTP ${res.status}`);
          }
          const data: { content: string } = await res.json();
          const result: SectionResult = {
            key: section.key,
            title: section.title,
            content: data.content,
            icon: section.icon,
            color: section.color,
          };
          setSections((prev) => {
            if (prev.find((s) => s.key === section.key)) return prev;
            return [...prev, result];
          });
          if (!completedKeys.current.has(section.key)) {
            completedKeys.current.add(section.key);
            setProgress((p) => p + 1);
          }
          return result;
        } catch {
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 5000));
          }
        }
      }
      setGenerationError(true);
      return null;
    };

    // Sequential — one section at a time so we never hit rate limits
    for (const section of SECTIONS) {
      await fetchSection(section);
    }
  }, [idea, answersRaw]);

  useEffect(() => {
    if (idea && !hasStarted.current) {
      hasStarted.current = true;
      generate();
    }
  }, [generate, idea]);

  const isComplete = progress >= SECTIONS.length;

  const allText = SECTIONS.map((s) => {
    const found = sections.find((r) => r.key === s.key);
    return found ? `## ${found.title}\n\n${found.content}` : "";
  })
    .filter(Boolean)
    .join("\n\n---\n\n");

  const orderedSections = SECTIONS.map((s) =>
    sections.find((r) => r.key === s.key)
  ).filter(Boolean) as SectionResult[];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sticky header */}
      <header className="sticky top-0 z-30 bg-white border-b border-gray-100 px-4 sm:px-6 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center">
              <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <span className="text-sm font-semibold text-gray-900">PromptForge</span>
          </div>
          <div className="flex items-center gap-2">
            {isComplete && sections.length > 0 && (
              <CopyButton text={allText} label="Copy All" />
            )}
            <button
              onClick={() => router.push("/")}
              className="text-sm font-medium text-gray-500 hover:text-gray-800 transition-colors px-3 py-1.5 rounded-lg hover:bg-gray-100"
            >
              Start Over
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        {/* Idea label */}
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-1">
            Your idea
          </p>
          <p className="text-lg font-medium text-gray-900">{idea}</p>
        </div>

        {/* Progress section — shown while generating */}
        {!isComplete && (
          <div className="mb-8 bg-white rounded-2xl border border-gray-100 p-6 shadow-sm fade-in">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-gray-700">
                Forging your output…
              </p>
              <span className="text-xs text-gray-400 font-medium">
                {progress} of {SECTIONS.length} sections
              </span>
            </div>
            <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-2 bg-blue-500 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${(progress / SECTIONS.length) * 100}%` }}
              />
            </div>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SECTIONS.map((s) => {
                const done = sections.some((r) => r.key === s.key);
                return (
                  <div
                    key={s.key}
                    className={`flex items-center gap-2 text-xs py-1 transition-colors duration-300 ${
                      done ? "text-gray-700" : "text-gray-400"
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0 transition-all duration-300 ${
                        done
                          ? "bg-emerald-500 border-emerald-500 text-white"
                          : "border-gray-300"
                      }`}
                    >
                      {done && (
                        <svg width="8" height="8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </span>
                    {s.title}
                  </div>
                );
              })}
            </div>
            {generationError && (
              <p className="mt-3 text-xs text-red-500">
                Some sections failed to generate. Try refreshing.
              </p>
            )}
          </div>
        )}

        {/* Completed sections */}
        <div className="flex flex-col gap-5">
          {orderedSections.map((section) => (
            <div
              key={section.key}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden fade-in"
            >
              {/* Card header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center flex-shrink-0 ${section.color}`}
                  >
                    {section.icon}
                  </div>
                  <h2 className="text-sm font-semibold text-gray-900">
                    {section.title}
                  </h2>
                </div>
                <CopyButton text={section.content} />
              </div>
              {/* Card body */}
              <div className="px-5 py-5">
                <FormattedContent text={section.content} />
              </div>
            </div>
          ))}
        </div>

        {/* All done footer message */}
        {isComplete && sections.length > 0 && (
          <div className="mt-8 text-center fade-in">
            <p className="text-sm text-gray-400">
              All 7 sections generated ·{" "}
              <button
                onClick={() => router.push("/")}
                className="text-blue-600 hover:underline"
              >
                Start a new idea
              </button>
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

export default function OutputPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-sm text-gray-400">Loading…</div>
        </div>
      }
    >
      <OutputContent />
    </Suspense>
  );
}
