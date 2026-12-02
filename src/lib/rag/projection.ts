// PCA 768 → 3 for the Ask my CV plot. Fitted once at ingest on the chunk vectors; the same projection places the
// question point Q at runtime, so Q lands among the chunks it is close to. Pure and import-free (runs under Node).

export type Projection = { mean: number[]; axes: number[][]; lo: number[]; span: number[] };
export type Point3 = [number, number, number];

// Unit length first, so distances in the plot follow cosine similarity (what retrieval ranks by).
const unit = (v: number[]) => {
  const n = Math.hypot(...v) || 1;
  return v.map((x) => x / n);
};
const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);

export function fitProjection(vectors: number[][]): Projection {
  const rows = vectors.map(unit);
  const d = rows[0].length;
  const mean = Array.from({ length: d }, (_, j) => rows.reduce((s, r) => s + r[j], 0) / rows.length);
  const c = rows.map((r) => r.map((x, j) => x - mean[j]));

  // Top 3 principal axes by power iteration, each kept orthogonal to the ones before. Deterministic start, so a
  // re-ingest of the same vectors gives the same plot.
  const axes: number[][] = [];
  for (let k = 0; k < 3; k++) {
    let v = unit(Array.from({ length: d }, (_, j) => ((j * 7 + k * 13) % 17) - 8));
    for (let it = 0; it < 200; it++) {
      const scores = c.map((r) => dot(r, v));
      let w = Array.from({ length: d }, (_, j) => c.reduce((s, r, i) => s + r[j] * scores[i], 0));
      for (const a of axes) {
        const p = dot(w, a);
        w = w.map((x, j) => x - p * a[j]);
      }
      v = unit(w);
    }
    axes.push(v);
  }

  const raw = c.map((r) => axes.map((a) => dot(r, a)));
  const lo = [0, 1, 2].map((k) => Math.min(...raw.map((p) => p[k])));
  const span = [0, 1, 2].map((k) => Math.max(...raw.map((p) => p[k])) - lo[k] || 1);
  return { mean, axes, lo, span };
}

/** Position in the plot's unit cube (0..1 per axis for the fitted chunks; a question can land slightly outside). */
export function project(v: number[], p: Projection): Point3 {
  const r = unit(v).map((x, j) => x - p.mean[j]);
  return [0, 1, 2].map((k) => (dot(r, p.axes[k]) - p.lo[k]) / p.span[k]) as Point3;
}
