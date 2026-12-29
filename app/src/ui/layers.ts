/** The least a part takes: a finger's height. */
export const LEAST = 52;

/** Each part as tall as its share of `all`. One too thin for its words gets the least there is, and the others share what is left. */
export function layersOf(amounts: number[], all: number): number[] {
  const thin = new Set<number>();
  for (;;) {
    const room = all - thin.size * LEAST;
    const sum = amounts.reduce((n, x, i) => (thin.has(i) ? n : n + x), 0);
    const tall = amounts.map((x, i) => (thin.has(i) || !sum ? LEAST : (room * x) / sum));
    const next = tall.findIndex((h, i) => h < LEAST && !thin.has(i));
    if (next < 0) return tall.map(Math.round);
    thin.add(next);
  }
}
