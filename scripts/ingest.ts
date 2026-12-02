// RAG phase 1–2 · Ingest: knowledge base → chunks → embeddings → src/content/generated/rag-index.json.
// Run after every change to src/content/knowledge/*.md:  npm run rag:ingest   (needs GEMINI_API_KEY)
// Idempotent: a chunk whose text, model and dimension are unchanged keeps its vector, so only edits are re-embedded.
// Without a key it still writes the chunks (no vectors) so the corpus can be reviewed; the API then answers 503.
// Then a PCA projection of the vectors (kept in the index, so the server can place a question) and each chunk's 3D
// position in src/content/generated/rag-plot.json, the small public file the Ask my CV plot draws.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { chunkMarkdown } from "../src/lib/rag/chunk.ts";
import { embedMany } from "../src/lib/rag/gemini.ts";
import { rag } from "../src/lib/rag/config.ts";
import { fitProjection, project, type Projection } from "../src/lib/rag/projection.ts";

type Entry = { id: string; source: string; text: string; hash: string; vector: number[] };
type Index = { model: string; dim: number; built: string; projection?: Projection; chunks: Entry[] };

const DIR = "src/content/knowledge";
const OUT = "src/content/generated/rag-index.json";
const PLOT = "src/content/generated/rag-plot.json";

if (!existsSync(DIR)) {
  console.error(`${DIR}/ is missing. It is git-ignored: put the knowledge base markdown there, then run again.`);
  process.exit(1);
}

const chunks = readdirSync(DIR)
  .filter((f) => f.endsWith(".md"))
  .sort()
  .flatMap((f) => chunkMarkdown(readFileSync(`${DIR}/${f}`, "utf8")));
const hash = (t: string) =>
  createHash("sha256").update(`${rag.embedModel}:${rag.embedDim}:${t}`).digest("hex").slice(0, 16);

const previous: Index | null = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : null;
const known = new Map(previous?.chunks.filter((c) => c.vector.length).map((c) => [c.hash, c.vector]) ?? []);

const entries: Entry[] = chunks.map((c) => {
  const h = hash(c.text);
  return { id: c.id, source: c.source, text: c.text, hash: h, vector: known.get(h) ?? [] };
});
const todo = entries.filter((e) => !e.vector.length);

if (todo.length && !rag.key) {
  console.warn(`GEMINI_API_KEY is not set: ${todo.length} chunk(s) written without vectors (KEY NOT READY).`);
} else if (todo.length) {
  for (let i = 0; i < todo.length; i += 90) {
    const batch = todo.slice(i, i + 90); // batchEmbedContents takes up to 100 requests
    const vectors = await embedMany(
      rag.key,
      rag.embedModel,
      rag.embedDim,
      batch.map((e) => e.text),
      "RETRIEVAL_DOCUMENT",
    );
    batch.forEach((e, j) => (e.vector = vectors[j].map((v) => Math.round(v * 1e5) / 1e5)));
  }
}

const round = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d;
let projection: Projection | undefined;
if (entries.every((e) => e.vector.length === rag.embedDim)) {
  const p = fitProjection(entries.map((e) => e.vector));
  // rounded before use, so the plot positions match what the server computes from the stored numbers
  projection = { ...p, mean: p.mean.map((x) => round(x, 6)), axes: p.axes.map((a) => a.map((x) => round(x, 6))) };
}
const points = projection
  ? entries.map((e) => ({ id: e.id, p: project(e.vector, projection).map((x) => round(x, 3)) }))
  : [];

const index: Index = {
  model: rag.embedModel,
  dim: rag.embedDim,
  built: new Date().toISOString(),
  projection,
  chunks: entries,
};
writeFileSync(OUT, JSON.stringify(index) + "\n");
writeFileSync(PLOT, JSON.stringify({ chunks: points }) + "\n");
console.log(
  `${entries.length} chunks · ${todo.length && rag.key ? todo.length : 0} embedded · ${entries.length - todo.length} reused → ${OUT}`,
);
