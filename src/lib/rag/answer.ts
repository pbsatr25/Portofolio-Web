import "server-only";
import index from "@/content/generated/rag-index.json";
import { rag } from "./config";
import { embedOne, generate } from "./gemini";
import { isPrivacyRequest, retrievalQuery } from "./guard";
import { project, type Projection } from "./projection";
import { REPLIES, formatContext, mapCitations, systemPrompt } from "./prompt";
import type { ChatResponse, ChatTurn } from "./types";
import { topK } from "./vector";

// RAG phase 3–5 · Orchestration: guard → embed question → retrieve → build prompt → generate → cite.
// Server-only: holds the API key and the full index.

type IndexChunk = { id: string; source: string; text: string; vector: number[] };
const chunks = (index.chunks as IndexChunk[]).filter((c) => c.vector.length === rag.embedDim);
// absent in an index built before the plot existed; the answer then just has no query point
const projection = (index as { projection?: Projection }).projection;

/** Live only with a key and an index built for the current embedding model. */
export const ragReady = () => !!rag.key && index.model === rag.embedModel && chunks.length > 0;

export async function answer(message: string, history: ChatTurn[]): Promise<ChatResponse> {
  const started = performance.now();
  const retrieved = (used: number) => ({ total: chunks.length, used, ms: Math.round(performance.now() - started) });

  // Path 3, enforced in code: private contact details are refused without calling the model.
  if (isPrivacyRequest(message))
    return { answer: REPLIES.privacy, mode: "blocked", citations: [], retrieved: retrieved(0) };

  const query = await embedOne(rag.key, rag.embedModel, rag.embedDim, retrievalQuery(message, history));
  const hits = topK(query, chunks, rag.matchCount, rag.threshold).map((h) => ({ ...h.item, score: h.score }));
  const point = projection && project(query, projection);

  const { text, blocked } = await generate(rag.key, rag.chatModel, systemPrompt(formatContext(hits)), [
    ...history,
    { role: "user", text: message },
  ]);
  if (blocked)
    return { answer: REPLIES.blocked, mode: "blocked", citations: [], retrieved: retrieved(hits.length), query: point };

  const { answer, citations } = mapCitations(text, hits);
  // Path 1 only when the answer actually cites the CV. A retrieved chunk is not enough: off-topic questions can
  // clear the threshold ("rekomendasi film" lands near the hobbies FAQ) and still get a chit-chat reply.
  return {
    answer,
    mode: citations.length ? "grounded" : "chat",
    citations,
    retrieved: retrieved(hits.length),
    query: point,
  };
}
