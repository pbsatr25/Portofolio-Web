// Contract between the Ask my CV UI, POST /api/chat and the pipeline. Change this first when the shape changes.
// Client-safe: types only.

export type ChatRole = "user" | "model";
export type ChatTurn = { role: ChatRole; text: string };

export type ChatRequest = {
  message: string; // 1–MAX_MESSAGE chars after trim
  history?: ChatTurn[]; // previous turns, oldest first; the server keeps only the last few
};

export type Citation = {
  index: number; // the [n] marker in the answer
  source: string; // e.g. "Pengalaman · Head of Software — PKM-KC UGM "Antistun""
  text: string; // chunk text, trimmed for display
  score: number; // cosine similarity, 2 decimals
};

/** grounded: answered from the CV · chat: light off-topic chat · blocked: privacy / safety refusal */
export type AnswerMode = "grounded" | "chat" | "blocked";

export type ChatResponse = {
  answer: string;
  mode: AnswerMode;
  citations: Citation[]; // only chunks the answer actually cites
  retrieved: { total: number; used: number; ms: number };
};

export type ChatError = { error: string; retryAfter?: number };

export const MAX_MESSAGE = 500;
export const MAX_HISTORY = 6;
