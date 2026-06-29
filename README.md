# PromptForge

Turn your app idea into a complete build kit in 2 minutes — no prompt engineering knowledge required.

## What it does

PromptForge asks you 6 smart, context-aware questions about your idea, then generates 7 sections to help you go from idea to launch:

| Section | What you get |
|---|---|
| **Your Prompt** | A senior-developer-quality prompt ready for Claude Code, Lovable, or Bolt |
| **Why This Stack** | Plain-English explanation of every technology chosen for your app |
| **APIs You Need** | Every API with free tier info, signup links, and where it fits in your app |
| **Common Mistakes** | 5–7 pitfalls specific to your app type — not generic advice |
| **How to Deploy** | Step-by-step guide for Vercel, Railway, or Render |
| **Business Brief** | Target audience, competitors, where to find first users, week-1 GTM plan |
| **Communities** | Subreddits, Discord servers, and Indian communities where your users live |

## Tech stack

- **Framework** — Next.js 14 (App Router)
- **Language** — TypeScript
- **Styling** — Tailwind CSS
- **AI** — Groq (LLaMA 3 via `groq-sdk`) for question generation and all 7 output sections

## Getting started

```bash
git clone https://github.com/PranavIsAFK/PromptForge.git
cd PromptForge
npm install
```

Create a `.env.local` file:

```env
GROQ_API_KEY=your_groq_api_key_here
```

Get a free API key at [console.groq.com](https://console.groq.com).

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploy on Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/PranavIsAFK/PromptForge)

Add `GROQ_API_KEY` as an environment variable in the Vercel project settings before deploying.

## Project structure

```
src/app/
├── page.tsx          # Landing page
├── build/page.tsx    # Idea input + 6-question conversation flow
├── output/page.tsx   # 7-section output display
└── api/
    ├── questions/route.ts   # Generates the next contextual question
    └── generate/route.ts    # Generates each output section
```

## Built by

Pranav Bisht · SRM KTR · 3rd Year CSE  
Free forever · No account needed
