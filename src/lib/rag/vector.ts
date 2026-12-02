// RAG phase 3 · Retrieval: cosine similarity over the in-memory index (≈30 chunks, so a linear scan is
// instant and needs no vector database). Pure.

export function cosine(a: ArrayLike<number>, b: ArrayLike<number>) {
  let dot = 0,
    na = 0,
    nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

/** The `count` best matches at or above `threshold`, best first. */
export function topK<T extends { vector: number[] }>(query: number[], items: T[], count: number, threshold: number) {
  return items
    .map((item) => ({ item, score: cosine(query, item.vector) }))
    .filter((m) => m.score >= threshold)
    .sort((a, b) => b.score - a.score)
    .slice(0, count);
}
