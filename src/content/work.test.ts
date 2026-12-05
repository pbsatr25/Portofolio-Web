import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { projects } from "./work";

// Guards the hand-edited project list: a typo here would break a URL or show an empty video slot.
describe("projects", () => {
  it("have unique, URL-safe slugs", () => {
    const slugs = projects.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("point at showcase and logo files that exist in public/", () => {
    for (const p of projects)
      for (const file of [p.video, p.poster, p.logo].filter(Boolean))
        expect(existsSync(`public${file}`), `${p.slug}: public${file}`).toBe(true);
  });
});
