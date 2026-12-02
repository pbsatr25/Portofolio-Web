// Gemini REST calls for embedding (phase 2) and generation (phase 5). Plain fetch, no SDK: two endpoints.
// Import-free apart from types, so scripts/ingest.ts can run it under plain Node. The API key is passed in,
// never read here, and this file is only reached from server code.
import type { ChatTurn } from "./types";

const BASE = "https://generativelanguage.googleapis.com/v1beta/models";

async function call<T>(key: string, model: string, method: string, body: unknown, timeoutMs: number): Promise<T> {
  const res = await fetch(`${BASE}/${model}:${method}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`Gemini ${method} ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json() as Promise<T>;
}

export type EmbedTask = "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY";

/** Embed many texts in one request (documents at ingest time). */
export async function embedMany(key: string, model: string, dim: number, texts: string[], task: EmbedTask) {
  const data = await call<{ embeddings: { values: number[] }[] }>(
    key,
    model,
    "batchEmbedContents",
    {
      requests: texts.map((text) => ({
        model: `models/${model}`,
        content: { parts: [{ text }] },
        taskType: task,
        outputDimensionality: dim,
      })),
    },
    60_000,
  );
  return data.embeddings.map((e) => e.values);
}

/** Embed one query (runtime). */
export async function embedOne(key: string, model: string, dim: number, text: string) {
  const data = await call<{ embedding: { values: number[] } }>(
    key,
    model,
    "embedContent",
    { content: { parts: [{ text }] }, taskType: "RETRIEVAL_QUERY" satisfies EmbedTask, outputDimensionality: dim },
    8_000,
  );
  return data.embedding.values;
}

type GenerateResponse = {
  candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
};

// Safety filter (docs/instruksi_pengembangan_chatbot_rag_portofolio.md §4).
const SAFETY = [
  { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_LOW_AND_ABOVE" },
  { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
  { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
  { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
];

/** Generate an answer. `blocked` is true when the safety filter stopped it (or it came back empty). */
export async function generate(key: string, model: string, system: string, turns: ChatTurn[]) {
  const data = await call<GenerateResponse>(
    key,
    model,
    "generateContent",
    {
      systemInstruction: { parts: [{ text: system }] },
      contents: turns.map((t) => ({ role: t.role, parts: [{ text: t.text }] })),
      generationConfig: {
        temperature: 0.6,
        maxOutputTokens: 600,
        // 2.5 Flash "thinks" by default and that spends the 600-token budget; answers here need no reasoning.
        thinkingConfig: { thinkingBudget: 0 },
      },
      safetySettings: SAFETY,
    },
    20_000,
  );
  const c = data.candidates?.[0];
  const text = (c?.content?.parts ?? [])
    .map((p) => p.text ?? "")
    .join("")
    .trim();
  const blocked = !!data.promptFeedback?.blockReason || c?.finishReason === "SAFETY" || !text;
  return { text, blocked };
}
