// Ask my CV copy. `sample` is a finished answer rendered on the server (SEO, and what shows before the first
// question or while the API is down); it has the same shape as a live /api/chat response.
export const ask = {
  title: "Ask my CV",
  description:
    "This box runs the kind of pipeline I built for Antistun. Your question is embedded, the closest pieces of my CV are pulled, and the answer cites them. Off-topic questions get a short, friendly reply that steers back to the work.",
  plotAlt:
    "3D embedding plot with axes dim 1, dim 2 and dim 3. The question point Q sits next to the three retrieved CV chunks, numbered 1 to 3, among the other chunks.",
  label: "Your question",
  placeholder: "Ask about my projects, stack or experience",
  submit: "Ask",
  busy: "Asking…",
  searching: "Searching my CV…",
  sources: "Retrieved CV chunks",
  status: (r: { used: number; total: number; ms: number }) =>
    r.used ? `Retrieved ${r.used} of ${r.total} chunks in ${r.ms} ms` : `No CV chunk matched (${r.ms} ms)`,
  modes: { chat: "Light chat · not from my CV", blocked: "Not something I can answer here" },
  errors: {
    notLive: "Ask my CV is not live yet. Here is a sample answer instead.",
    retry: "Try again",
    rateLimited: (s: number) => `Too many questions. Try again in ${s} s.`,
  },
  suggestion: "Try “Which embedding models have you used?” or “What is Shardfall?”",
  sample: {
    question: "What did you build for Antistun?",
    answer:
      "I led the software team and built the AI assistant: a RAG pipeline on Gemini with pgvector hybrid search in Supabase. Every answer cites WHO or Kemenkes material and passes a faithfulness check, with a fixed template when it fails. We presented it at PIMNAS 39.",
    mode: "grounded" as const,
    retrieved: { used: 3, total: 26, ms: 212 },
    citations: [
      {
        index: 1,
        id: "pengalaman-akademik-proyek-teknis-ai-head-of-software-head-of-multimedia-pkm-kc-ugm-antistun-januari-november-2026",
        source: "CV / Antistun",
        score: 0.84,
        text: "Built a RAG assistant on Gemini with pgvector hybrid search in Supabase.",
      },
      {
        index: 2,
        id: "tanya-jawab-singkat-faq-q-apa-saja-proyek-ai-dan-software-engineering-unggulan-yang-pernah-dibuat-prihastomo",
        source: "CV / Projects",
        score: 0.79,
        text: "Safety layers: question classification, WHO and Kemenkes citations, faithfulness check, template fallback.",
      },
      {
        index: 3,
        id: "penghargaan-kompetisi-sertifikasi",
        source: "CV / Awards",
        score: 0.71,
        text: "Presented the project at PIMNAS 39, the national student science week.",
      },
    ],
  },
};

export const play = {
  title: "Prompt Defender",
  description:
    "Hallucinations are raining on the model. Fire citations, chain the blasts, and catch relevant chunks to reload. A small arcade game about grounding every answer.",
  meta: "Canvas 2D · desktop and mobile · four waves and a boss",
  previewAlt:
    "Prompt Defender gameplay preview: blue hallucinations fall toward the model while a citation beam fires upward. Wave 4, score 1770.",
  hud: { wave: "4", score: "1770", tag: "Preview · tap to fire · catch white chunks" },
  cta: "Play game",
  secondary: "How it works",
};

// In-game copy for Prompt Defender (src/components/canvas/PromptDefenderGame.tsx).
export const game = {
  eyebrow: "PBS / Playground",
  title: "Prompt Defender",
  rules: [
    "Hallucinations fall toward your documents and the LLM.",
    "Click or tap to fire a citation. Its blast chains through anything nearby.",
    "Blast the white chunks to reload three citations.",
    "Four waves, each with a new threat. The last one is a boss.",
    "Keyboard: arrows aim, Enter fires, Space pauses.",
  ],
  // banner shown at the start of each wave (index = wave number)
  waves: [
    "",
    "Hallucinations incoming",
    "New: confabulations split mid-air",
    "New: jailbreaks, thin and fast",
    "Boss: The Hallucinator",
  ],
  boss: "The Hallucinator",
  docs: ["Facts", "Sources", "Docs", "Citations"],
  base: "LLM",
  over: "Well grounded. Chain your blasts and save citations for the boss.",
  won: "Every wave grounded and The Hallucinator is down.",
  stats: { wave: "wave reached", grounded: "hallucinations grounded", chain: "best chain", best: "your best" },
  again: "Defend again",
  copy: "Copy my score",
  copied: "Copied",
  share: (score: number, url: string) =>
    `I scored ${score} in Prompt Defender, a small arcade game about grounding LLM answers. ${url}/#play`,
};
