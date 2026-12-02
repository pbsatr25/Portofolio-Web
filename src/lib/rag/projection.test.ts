import { describe, expect, it } from "vitest";
import { fitProjection, project } from "./projection";

// 5-d points: big spread on dim 0, medium on dim 1, small on dim 2, a constant offset on dim 4.
const data = Array.from({ length: 30 }, (_, i) => {
  const t = i / 29 - 0.5;
  return [6 * t, 2 * Math.sin(i * 1.7), 0.5 * Math.cos(i * 2.3), 0, 10];
});

describe("PCA projection for the Ask my CV plot", () => {
  const p = fitProjection(data);

  it("finds the axis with the most spread first", () => {
    expect(p.axes).toHaveLength(3);
    // vectors are unit-normalised first, so dim 0 dominates but not perfectly
    expect(Math.abs(p.axes[0][0])).toBeGreaterThan(0.9);
    for (const a of p.axes) expect(Math.hypot(...a)).toBeCloseTo(1, 6);
    expect(p.axes[0].reduce((s, x, j) => s + x * p.axes[1][j], 0)).toBeCloseTo(0, 6); // orthogonal
  });

  it("maps the fitted points into the unit cube, touching both ends of every axis", () => {
    const pts = data.map((v) => project(v, p));
    for (let k = 0; k < 3; k++) {
      const col = pts.map((q) => q[k]);
      expect(Math.min(...col)).toBeCloseTo(0, 6);
      expect(Math.max(...col)).toBeCloseTo(1, 6);
    }
  });

  it("is scale-invariant like cosine similarity", () => {
    expect(
      project(
        data[3].map((x) => x * 7),
        p,
      ),
    ).toEqual(project(data[3], p).map((x) => expect.closeTo(x, 9)));
  });
});
