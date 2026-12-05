import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { awards } from "./awards";

// Guards the hand-edited list: newest first (the page promises it), one featured entry, local files that exist.
describe("awards", () => {
  it("are listed newest first with one featured entry", () => {
    expect(awards.map((x) => x.year)).toEqual([...awards.map((x) => x.year)].sort((p, q) => q - p));
    expect(awards.filter((x) => x.featured)).toHaveLength(1);
  });

  it("point at local certificates and images that exist in public/", () => {
    for (const x of awards)
      for (const file of [x.href, x.featured?.image].filter((f) => f?.startsWith("/")))
        expect(existsSync(`public${file}`), `${x.title}: public${file}`).toBe(true);
  });
});
