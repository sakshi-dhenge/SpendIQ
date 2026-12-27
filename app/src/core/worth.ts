import { current, type Book } from './about.ts';

const words = (s: string) => s.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);

/** True when this purchase is known to be worth it to them. "Biryani" also covers "Chicken biryani", and the closest answer wins. */
export function isWorthIt(book: Book, item: string, now: Date): boolean {
  const said = words(item);
  const known = current(book, now)
    .flatMap((f) => (f.key === 'worth' ? [{ value: f.value, words: words(f.subject) }] : []))
    .filter((f) => f.words.length && f.words.every((w) => said.includes(w)))
    .sort((a, b) => b.words.length - a.words.length);
  return known[0]?.value === 'yes';
}
