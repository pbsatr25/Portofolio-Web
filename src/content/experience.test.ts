import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { experience } from "./experience";
import { projects } from "./work";

// Guards the hand-edited experience list: a typo would break a /cv anchor, a case study link or show a broken image.
const items = experience.years.flatMap((y) => y.items);

// Pixel size from a WebP header (lossy VP8, lossless VP8L or extended VP8X), enough to check the stored w × h.
function webpSize(file: string) {
  const b = readFileSync(file);
  const kind = b.toString("ascii", 12, 16);
  if (kind === "VP8X") return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === "VP8L") {
    const bits = b.readUInt32LE(21);
    return [1 + (bits & 0x3fff), 1 + ((bits >> 14) & 0x3fff)];
  }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

describe("experience", () => {
  it("has unique, URL-safe ids", () => {
    const ids = items.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("links only to case studies that exist", () => {
    for (const i of items) if (i.caseStudy) expect(projects.map((p) => p.slug)).toContain(i.caseStudy);
  });

  it("points at logos and photos that exist in public/", () => {
    for (const i of items)
      for (const file of [i.logo, ...(i.photos ?? []).map((p) => p.src)].filter(Boolean))
        expect(existsSync(`public${file}`), `${i.id}: public${file}`).toBe(true);
  });

  it("stores each photo's real pixel size, so its frame has the right ratio", () => {
    for (const i of items)
      for (const p of i.photos ?? []) expect([p.w, p.h], `${i.id}: ${p.src}`).toEqual(webpSize(`public${p.src}`));
  });
});
