// RAG phase 1 · Ingestion: header-based chunking (no dependency; replaces LangChain's MarkdownHeaderTextSplitter).
// One chunk = one section under the deepest heading, so a project or a role is never cut in half. Each chunk
// carries its heading path both as metadata and inside its text, so the embedding keeps the context. The document
// title (with the full name) heads every chunk too; otherwise the FAQ chunks, which repeat the name, outrank the
// right section for any question that mentions it ("Prihastomo sekolah SMA di mana?").
// Pure and import-free: also run by scripts/ingest.ts under plain Node.

export type Chunk = {
  id: string; // stable, from the heading path
  source: string; // citation label shown to the user: the deepest heading, e.g. "Head of Software — Antistun"
  path: string[]; // heading trail, top-down (without the document title)
  text: string; // heading path + body, what gets embedded
};

const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// "3. Pengalaman Akademik, Proyek Teknis & AI" → "Pengalaman Akademik, Proyek Teknis & AI"
const clean = (h: string) =>
  h
    .replace(/^\d+\.\s*/, "")
    .replace(/\*\*/g, "")
    .trim();
// "Head of Software — PKM-KC UGM "Antistun" (Januari – November 2026)" → "Head of Software — PKM-KC UGM "Antistun""
const short = (h: string) => h.replace(/\s*\([^)]*\)\s*$/, "").trim();

export function chunkMarkdown(md: string): Chunk[] {
  const out: Chunk[] = [];
  const trail: string[] = []; // index 0 = "#", 1 = "##", 2 = "###"
  let body: string[] = [];

  const flush = () => {
    const text = body
      .join("\n")
      .replace(/^-{3,}\s*$/gm, "")
      .trim();
    body = [];
    const path = trail.slice(1).filter(Boolean); // drop the document title
    if (!text || !path.length) return;
    const source = short(path[path.length - 1]).replace(/^Q:\s*/, "FAQ · ");
    const title = trail[0] ? `${trail[0]}\n` : "";
    out.push({ id: slug(path.join(" ")), source, path, text: `${title}${path.join(" > ")}\n${text}` });
  };

  for (const line of md.split(/\r?\n/)) {
    const h = /^(#{1,3})\s+(.+)$/.exec(line);
    if (!h) {
      body.push(line);
      continue;
    }
    flush();
    const level = h[1].length - 1;
    trail[level] = clean(h[2]);
    trail.length = level + 1;
  }
  flush();
  return out;
}
