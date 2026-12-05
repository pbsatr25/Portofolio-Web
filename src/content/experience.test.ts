import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { experience } from "./experience";
import { projects } from "./work";

// Guards the hand-edited experience list: a typo would break a /cv anchor, a case study link or show a broken image.
const items = experience.years.flatMap((y) => y.items);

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
});
