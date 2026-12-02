import { describe, expect, it } from "vitest";
import index from "@/content/generated/rag-index.json";
import { chunkMarkdown } from "./chunk";

const md = `# Profil

## 1. Identitas

* **Nama:** A

### Ringkasan
Teks ringkasan.

---

## 3. Pengalaman

### Head of Software — Antistun (Januari – November 2026)
* Next.js, Supabase.

### Developer — Shardfall (Oktober 2026)
* React.
`;

describe("chunkMarkdown", () => {
  it("splits on the deepest heading and keeps the heading path in the text", () => {
    const chunks = chunkMarkdown(md);
    expect(chunks.map((c) => c.path)).toEqual([
      ["Identitas"],
      ["Identitas", "Ringkasan"],
      ["Pengalaman", "Head of Software — Antistun (Januari – November 2026)"],
      ["Pengalaman", "Developer — Shardfall (Oktober 2026)"],
    ]);
    expect(chunks[2].text.startsWith("Profil\nPengalaman > Head of Software")).toBe(true); // title heads every chunk
    expect(chunks[2].text).toContain("Next.js, Supabase.");
  });

  it("gives short citation labels and stable ids, and drops separators and empty sections", () => {
    const chunks = chunkMarkdown(md);
    expect(chunks[2].source).toBe("Head of Software — Antistun");
    expect(chunks[2].id).toBe("pengalaman-head-of-software-antistun-januari-november-2026");
    expect(chunks.every((c) => !c.text.includes("---"))).toBe(true);
    expect(chunks.find((c) => c.path[0] === "Pengalaman" && c.path.length === 1)).toBeUndefined();
  });

  // The corpus source is git-ignored (local only); the committed index is what ships, so check that instead.
  it("the committed index holds whole, unique, embedded sections", () => {
    const chunks = index.chunks;
    expect(chunks.length).toBeGreaterThan(25);
    expect(new Set(chunks.map((c) => c.id)).size).toBe(chunks.length);
    const antistun = chunks.find((c) => c.source.includes("Antistun"))!;
    expect(antistun.text).toContain("faithfulness check"); // the whole project stayed in one chunk
    expect(chunks.every((c) => c.vector.length === index.dim)).toBe(true); // ingest ran with a key
  });
});
