# Ask my CV — RAG pipeline

Retrieval-augmented chatbot for the portfolio. Spec: `docs/instruksi_pengembangan_chatbot_rag_portofolio.md`
(local). Corpus: `src/content/knowledge/*.md` — git-ignored, kept only on the author's machine. The built index
(`src/content/generated/rag-index.json`) is committed and contains the chunk text, so the content is still public
in the repo and through the bot: never put phone numbers, addresses or anything private in the corpus.

## Lifecycle

| Phase       | What                                                                                                   | Where                                                                     |
| ----------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| 1. Ingest   | Markdown → one chunk per deepest heading, heading path kept in the text                                | `chunk.ts`, `scripts/ingest.ts`                                           |
| 2. Embed    | Gemini embedding, 768-d, `RETRIEVAL_DOCUMENT`; unchanged chunks reuse their vector                     | `gemini.ts`, `scripts/ingest.ts` → `src/content/generated/rag-index.json` |
| 3. Retrieve | Question embedded (`RETRIEVAL_QUERY`), cosine over the in-memory index, top 4 ≥ 0.62 (measured)        | `vector.ts`, `answer.ts`                                                  |
| 4. Augment  | Chunks wrapped as numbered `<chunk>` data in the 3-path system prompt; no match → fallback string      | `prompt.ts`                                                               |
| 5. Generate | Gemini 3.5 Flash-Lite, temperature 0.6, 600 tokens, safety filter; `[n]` markers mapped back to chunks | `gemini.ts`, `prompt.ts`                                                  |
| Guardrails  | Input ≤ 500 chars, last 6 turns, privacy requests refused in code, IP rate limit 5/min · 30/day        | `guard.ts`, `src/app/api/chat/route.ts`                                   |
| 6. Evaluate | QA set (facts, hobbies, chit-chat, privacy, injection) against a running site                          | `eval/questions.json`, `scripts/eval.ts`                                  |
| 7. Serve    | `POST /api/chat` → `ChatResponse` (`types.ts`); UI in `src/components/sections/AskChat.tsx`            |                                                                           |

Why no vector database: ~30 chunks fit in memory and a linear scan takes microseconds. No database means no
service-role key to leak and no access rules to misconfigure. Move to pgvector only if the corpus grows into the
thousands.

## Run

```bash
# .env.local: GEMINI_API_KEY=...   (server only, never NEXT_PUBLIC_)
npm run rag:ingest        # after every change to src/content/knowledge — commit the regenerated index
npm run build && npm start
npm run rag:eval          # 18 questions; tune RAG_MATCH_THRESHOLD until all pass
```

On Vercel add `GEMINI_API_KEY` under Settings → Environment Variables and redeploy. Without it, or without vectors
in the index, `/api/chat` answers 503 and the page keeps showing the sample answer.
