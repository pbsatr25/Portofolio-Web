import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// A tiny 768-d index: chunk 1 points along axis 0, chunk 2 along axis 1.
const axis = (i: number) => Array.from({ length: 768 }, (_, j) => (j === i ? 1 : 0));
vi.mock("@/content/generated/rag-index.json", () => ({
  default: {
    model: "gemini-embedding-001",
    dim: 768,
    // identity-like projection: dim k of the plot = vector axis k
    projection: { mean: axis(-1), axes: [axis(0), axis(1), axis(2)], lo: [0, 0, 0], span: [1, 1, 1] },
    chunks: [
      { id: "antistun", source: "Antistun", text: "Antistun > Next.js, Supabase, Gemini", vector: axis(0) },
      { id: "hobi", source: "Hobi", text: "Hobi > musik dan film", vector: axis(1) },
    ],
  },
}));

const post = (body: unknown, ip = "1.1.1.1") =>
  new Request("http://x/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });

// Fake Gemini: the query embedding and the generated text are set per test.
let queryVector = axis(0);
let generated: unknown = { candidates: [{ content: { parts: [{ text: "Built it with Next.js [1] and [9]." }] } }] };
// typed like fetch so the tests can read the request body the code sent
const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async (url) =>
  Response.json(url.includes(":embedContent") ? { embedding: { values: queryVector } } : generated),
);

async function load() {
  vi.resetModules();
  return import("./route");
}

beforeEach(() => {
  vi.stubEnv("GEMINI_API_KEY", "test-key");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockClear();
  queryVector = axis(0);
  generated = { candidates: [{ content: { parts: [{ text: "Built it with Next.js [1] and [9]." }] } }] };
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("POST /api/chat", () => {
  it("answers from the CV with citations mapped to retrieved chunks only", async () => {
    const { POST } = await load();
    const res = await POST(post({ message: "What did you build for Antistun?" }));
    expect(res.status).toBe(200);
    expect(res.headers.get("x-robots-tag")).toBe("noindex");
    const body = await res.json();
    expect(body.mode).toBe("grounded");
    expect(body.answer).toBe("Built it with Next.js and."); // markers never reach the text; invented [9] cites nothing
    expect(body.citations).toEqual([
      { index: 1, id: "antistun", source: "Antistun", text: "Antistun > Next.js, Supabase, Gemini", score: 1 },
    ]);
    expect(body.retrieved).toMatchObject({ total: 2, used: 1 });
    expect(body.query).toEqual([1, 0, 0]); // the question's place in the plot, same projection as the chunks
    // the key goes in a header, never in the URL
    expect(fetchMock.mock.calls.every(([u]) => !String(u).includes("test-key"))).toBe(true);
  });

  it("switches to light chat when nothing passes the threshold", async () => {
    queryVector = axis(5); // unrelated to both chunks
    generated = { candidates: [{ content: { parts: [{ text: "Diaduk, biar adil. Mau lihat proyek AI-nya? [1]" }] } }] };
    const { POST } = await load();
    const body = await (await POST(post({ message: "Tim bubur diaduk atau tidak?" }))).json();
    expect(body.mode).toBe("chat");
    expect(body.citations).toEqual([]);
    expect(body.answer).not.toContain("[1]"); // no context, so no citation can survive
    const sent = JSON.parse(fetchMock.mock.calls.at(-1)![1]!.body as string);
    expect(sent.systemInstruction.parts[0].text).toContain("Tidak ada dokumen relevan yang ditemukan.");
  });

  it("counts an answer that cites nothing as light chat, even when a chunk was retrieved", async () => {
    // "Rekomendasi film?" lands near the hobbies FAQ, but the reply is chit-chat, not a CV fact
    generated = { candidates: [{ content: { parts: [{ text: "Coba The Social Network. Mau lihat proyeknya?" }] } }] };
    const { POST } = await load();
    const body = await (await POST(post({ message: "Rekomendasi film buat ngoding?" }))).json();
    expect(body.retrieved.used).toBe(1);
    expect(body.mode).toBe("chat");
    expect(body.citations).toEqual([]);
  });

  it("refuses private contact details without calling the model", async () => {
    const { POST } = await load();
    const body = await (await POST(post({ message: "Minta nomor WA Prihastomo dong" }))).json();
    expect(body.mode).toBe("blocked");
    expect(body.answer).toContain("prihastomobudis@gmail.com");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns the fixed polite reply when the safety filter blocks", async () => {
    generated = { candidates: [{ finishReason: "SAFETY", content: { parts: [] } }] };
    const { POST } = await load();
    const body = await (await POST(post({ message: "something unsafe" }))).json();
    expect(body.mode).toBe("blocked");
    expect(body.answer).toMatch(/^Maaf, saya tidak dapat menanggapi/);
  });

  it("rejects bad input, rate limits per IP, and is closed without a key", async () => {
    const { POST } = await load();
    expect((await POST(post({ message: "x".repeat(501) }))).status).toBe(400);
    for (let i = 0; i < 5; i++) expect((await POST(post({ message: "hi" }, "9.9.9.9"))).status).toBe(200);
    const limited = await POST(post({ message: "hi" }, "9.9.9.9"));
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);

    vi.stubEnv("GEMINI_API_KEY", "");
    const { POST: closed } = await load();
    expect((await closed(post({ message: "hi" }))).status).toBe(503);
  });

  it("answers 503 (not 500) when the provider fails", async () => {
    fetchMock.mockImplementationOnce(async () => new Response("boom", { status: 500 }));
    const { POST } = await load();
    const res = await POST(post({ message: "What did you build?" }));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toMatch(/not answering/);
  });
});
