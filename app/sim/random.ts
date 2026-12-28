/** The same seed always gives the same people, so a changed score is a changed app. */
export type Random = ReturnType<typeof randomFrom>;

/** `SEED=2 npm run sim` lives the same people through other days, to see that a score isn't the luck of one draw. */
const SEED = process.env.SEED ?? '';
export function randomFrom(name: string) {
  let a = [...name, ...SEED].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const whole = (from: number, to: number) => from + Math.floor(next() * (to - from + 1));
  return {
    whole,
    chance: (p: number) => next() < p,
    pick: <T>(xs: readonly T[]): T => xs[Math.floor(next() * xs.length)],
    digits: (n: number) => Array.from({ length: n }, (_, i) => whole(i ? 0 : 1, 9)).join(''),
    /** Most prices are near the usual one, and a few are far above it. */
    near: (usual: number) => Math.max(5, Math.round(usual * (0.55 + next() * 0.9) * (next() < 0.06 ? 2 : 1))),
  };
}
