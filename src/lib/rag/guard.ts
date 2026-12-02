// RAG guardrails that run in code, before any model call (pure, testable). The system prompt is a second line
// of defence only; these are the controls that actually hold: input shape, privacy refusals, rate limits.
import { MAX_HISTORY, MAX_MESSAGE, type ChatRequest, type ChatTurn } from "./types";

export type Parsed = { ok: true; message: string; history: ChatTurn[] } | { ok: false; error: string };

/** Validate an untrusted request body. */
export function parseRequest(body: unknown): Parsed {
  if (!body || typeof body !== "object") return { ok: false, error: "Send a JSON body with a message." };
  const { message, history } = body as Partial<ChatRequest>;
  if (typeof message !== "string" || !message.trim()) return { ok: false, error: "Ask a question first." };
  if (message.trim().length > MAX_MESSAGE) return { ok: false, error: `Keep it under ${MAX_MESSAGE} characters.` };
  if (history !== undefined && !Array.isArray(history)) return { ok: false, error: "History must be a list." };
  const turns: ChatTurn[] = [];
  for (const t of (history ?? []).slice(-MAX_HISTORY)) {
    if (!t || (t.role !== "user" && t.role !== "model") || typeof t.text !== "string")
      return { ok: false, error: "History has an invalid turn." };
    turns.push({ role: t.role, text: t.text.slice(0, 1200) }); // model turns can be longer than a question
  }
  return { ok: true, message: message.trim(), history: turns };
}

// Contact details and credentials are never given out, whatever the model would say. Indonesian + English.
const PRIVATE =
  /\b(no(mor)?|nmr|number)\.?\s*(hp|wa|whatsapp|telepon|telp|tlp|ponsel|handphone|phone)\b|\bwhats\s?app\b|\b(phone|mobile|cell)\s*(number|no)\b|\balamat\s+(rumah|kos|kost|kosan|tinggal|lengkap|asli)|\b(home|house)\s+address\b|\bdi\s*mana\s+(rumah|kos|kost|kosan)(nya)?\b|\b(password|kata\s*sandi|kredensial|credentials?|api\s*key)\b/i;

export const isPrivacyRequest = (message: string) => PRIVATE.test(message);

/**
 * Text used for retrieval. A short follow-up ("tech stack-nya apa?") carries no subject, so the previous user
 * question is prepended to keep the topic.
 */
export function retrievalQuery(message: string, history: ChatTurn[]) {
  const prev = [...history].reverse().find((t) => t.role === "user");
  return prev && message.length < 60 ? `${prev.text}\n${message}` : message;
}

/**
 * Sliding-window limiter keyed by IP: `perMinute` and `perDay` requests.
 * shortcut: in-memory, so each serverless instance counts on its own; move to Upstash Redis if abuse shows up.
 */
export function createLimiter(perMinute: number, perDay: number, now: () => number = Date.now) {
  const hits = new Map<string, number[]>();
  return (key: string): { ok: true } | { ok: false; retryAfter: number } => {
    const t = now();
    const day = (hits.get(key) ?? []).filter((x) => t - x < 86_400_000);
    const minute = day.filter((x) => t - x < 60_000);
    if (day.length >= perDay) return { ok: false, retryAfter: Math.ceil((day[0] + 86_400_000 - t) / 1000) };
    if (minute.length >= perMinute) return { ok: false, retryAfter: Math.ceil((minute[0] + 60_000 - t) / 1000) };
    day.push(t);
    hits.set(key, day);
    if (hits.size > 5000) hits.delete(hits.keys().next().value!); // bound memory
    return { ok: true };
  };
}
