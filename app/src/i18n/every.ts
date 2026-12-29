import { LATER, type First, type Lang, type Later } from '../core/langs.ts';

type Words = Record<string, unknown>;
/** What each later language has, by the name its table is exported under. A language is only fetched once somebody chooses it. */
const said: Partial<Record<Later, Words>> = {};
const made: [name: string, over: (lang: Later, words: Words) => void][] = [];

const isTable = (x: unknown): x is Words => !!x && typeof x === 'object' && !Array.isArray(x);
/** A line that is still missing is said in English, so a new one never breaks a language. */
const filled = (en: unknown, own: unknown): unknown =>
  own === undefined ? en : isTable(en) && isTable(own) ? { ...own, ...Object.fromEntries(Object.entries(en).map(([k, v]) => [k, filled(v, own[k])])) } : own;

/** One table in every language: three are written beside each other, and the rest come from `i18n/<language>/`, under the same name. */
export function inEvery<T>(name: string, three: Record<First, T>): Record<Lang, T> {
  const all = { ...three, ...Object.fromEntries(LATER.map((l) => [l, three['en-IN']])) } as Record<Lang, T>;
  const over = (lang: Later, words: Words) => { all[lang] = filled(three['en-IN'], words[name]) as T; };
  for (const [lang, words] of Object.entries(said)) over(lang as Later, words);
  made.push([name, over]);
  return all;
}

/** Puts a language's words into every table, also into those made later. */
export function speak(lang: Later, words: Words) {
  said[lang] = words;
  for (const [, over] of made) over(lang, words);
}
