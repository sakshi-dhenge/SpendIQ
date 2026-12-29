/** What the layers take together, and the least one of them takes: a finger's height. */
const ALL = 208;
export const LEAST = 52;

/** Each layer as tall as its share of the bank. One too thin for its words gets the least there is, and the others share what is left. */
export function layersOf(amounts: number[]): number[] {
  const thin = new Set<number>();
  for (;;) {
    const room = ALL - thin.size * LEAST;
    const sum = amounts.reduce((n, x, i) => (thin.has(i) ? n : n + x), 0);
    const tall = amounts.map((x, i) => (thin.has(i) || !sum ? LEAST : (room * x) / sum));
    const next = tall.findIndex((h, i) => h < LEAST && !thin.has(i));
    if (next < 0) return tall.map(Math.round);
    thin.add(next);
  }
}
