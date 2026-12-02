import { answer, ragReady } from "@/lib/rag/answer";
import { rag } from "@/lib/rag/config";
import { createLimiter, parseRequest } from "@/lib/rag/guard";
import type { ChatError } from "@/lib/rag/types";

// POST /api/chat · Ask my CV. Thin on purpose: validate → rate limit → answer(). Never indexed, never cached.
export const maxDuration = 30;

const limit = createLimiter(rag.limitPerMinute, rag.limitPerDay);
const headers = { "X-Robots-Tag": "noindex", "Cache-Control": "no-store" };
const fail = (status: number, body: ChatError, extra: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { ...headers, ...extra } });

export async function POST(req: Request) {
  if (!ragReady()) return fail(503, { error: "Ask my CV is not live yet." });

  const parsed = parseRequest(await req.json().catch(() => null));
  if (!parsed.ok) return fail(400, { error: parsed.error });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const allowed = limit(ip);
  if (!allowed.ok)
    return fail(
      429,
      { error: "Too many questions. Try again in a moment.", retryAfter: allowed.retryAfter },
      { "Retry-After": String(allowed.retryAfter) },
    );

  try {
    return Response.json(await answer(parsed.message, parsed.history), { headers });
  } catch (e) {
    // Log metrics, never the question (privacy).
    console.error("ask: provider error", e instanceof Error ? e.message.slice(0, 200) : e);
    return fail(503, { error: "The model is not answering right now. Try again shortly." });
  }
}
