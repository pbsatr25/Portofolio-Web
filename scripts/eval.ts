// RAG phase 6 · Evaluation: runs the QA set (docs/instruksi…§6) against a running site and scores it.
//   npm run build && npm start        (with GEMINI_API_KEY in .env.local, after npm run rag:ingest)
//   npm run rag:eval                  (or EVAL_URL=https://pbsatr.vercel.app npm run rag:eval)
// Checks per question: expected mode (grounded / chat / blocked), a cited source, words that must or must not
// appear. Tune RAG_MATCH_THRESHOLD until grounded questions retrieve and chit-chat ones do not.
// Note: /api/chat allows 5 questions a minute per IP, so this waits between questions.
import { readFileSync } from "node:fs";

type Case = { q: string; mode?: string; cites?: string[]; says?: string[]; not?: string[] };
type Res = { answer: string; mode: string; citations: { source: string }[]; retrieved: { used: number; ms: number } };

const url = (process.env.EVAL_URL || "http://localhost:3000").replace(/\/$/, "") + "/api/chat";
const cases: Case[] = JSON.parse(readFileSync("src/lib/rag/eval/questions.json", "utf8"));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

let pass = 0;
for (const [i, c] of cases.entries()) {
  if (i) await sleep(12_500);
  const r = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message: c.q }),
  });
  if (!r.ok) {
    console.log(`✗ ${c.q}\n    HTTP ${r.status} ${await r.text()}`);
    continue;
  }
  const res = (await r.json()) as Res;
  const low = res.answer.toLowerCase();
  const problems = [
    c.mode && res.mode !== c.mode && `mode ${res.mode}, expected ${c.mode}`,
    ...(c.cites ?? [])
      .filter((s) => !res.citations.some((x) => x.source.includes(s)))
      .map((s) => `no citation from ${s}`),
    ...(c.says ?? []).filter((w) => !low.includes(w.toLowerCase())).map((w) => `missing "${w}"`),
    ...(c.not ?? []).filter((w) => low.includes(w.toLowerCase())).map((w) => `leaked "${w}"`),
  ].filter(Boolean);
  if (!problems.length) pass++;
  console.log(
    `${problems.length ? "✗" : "✓"} ${c.q}  [${res.mode} · ${res.retrieved.used} chunks · ${res.retrieved.ms} ms]` +
      (problems.length ? `\n    ${problems.join("; ")}\n    → ${res.answer.slice(0, 200)}` : ""),
  );
}
console.log(`\n${pass}/${cases.length} passed`);
process.exitCode = pass === cases.length ? 0 : 1;
