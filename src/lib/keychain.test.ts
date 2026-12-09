import { describe, expect, it } from "vitest";
import { charmTarget, KEYCHAIN } from "./keychain";

describe("charmTarget", () => {
  it("starts at the modelled pose and sways within ±2° once the idle has faded in", () => {
    expect(charmTarget(0, 0, 1.2, -1, 0)).toBe(0);
    for (let t = 2; t < 10; t += 0.37)
      expect(Math.abs(charmTarget(0, t, 1.2, -1, 0))).toBeLessThanOrEqual(KEYCHAIN.sway);
  });

  it("leans the hovered charm toward the cursor and its neighbours away", () => {
    const at = (i: number, side: number) => charmTarget(i, 0, 0, 2, side);
    expect(at(2, 1)).toBeCloseTo(KEYCHAIN.tilt);
    expect(at(2, -1)).toBeCloseTo(-KEYCHAIN.tilt);
    expect(at(1, 1)).toBeCloseTo(-KEYCHAIN.give); // left neighbour moves left
    expect(at(3, 1)).toBeCloseTo(KEYCHAIN.give); // right neighbour moves right
    expect(at(0, 1)).toBe(0); // the rest stay put
  });
});
