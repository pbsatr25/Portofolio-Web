// RAG settings. Secrets come only from server env; nothing here is NEXT_PUBLIC. Import-free so the ingest
// script can use it too.

export const rag = {
  key: process.env.GEMINI_API_KEY ?? "",
  // gemini-2.5-flash from the spec is closed to new keys; 3.5 Flash-Lite answers in ~1 s (3.5 Flash took ~30 s).
  chatModel: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  // Same model + dimension at ingest and at query time, or the vectors are not comparable.
  embedModel: process.env.GEMINI_EMBED_MODEL || "gemini-embedding-001",
  embedDim: 768,
  matchCount: 4,
  // Retrieval cut-off, measured on the eval set: the right chunk scores 0.63–0.74 (English questions against the
  // Indonesian corpus sit lowest), so the spec's 0.70 dropped valid answers. Re-tune after each ingest.
  threshold: Number(process.env.RAG_MATCH_THRESHOLD) || 0.62,
  limitPerMinute: 5,
  limitPerDay: 30,
};
