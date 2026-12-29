/** What a program can score in one answer, and the purse that stops a paid run before its limit. No model is asked here. */
import { isKnown, saidIn } from '../../../app/src/ai/agent/numbers.ts';

/** The six things every conversation is scored on. Only the first is pass or fail. */
export const THINGS = ['figures', 'understood', 'knowledge', 'tip', 'natural', 'thread'] as const;
export type Thing = (typeof THINGS)[number];

/** What one answer must do. Each line is a pattern and what it stands for, so a failure can be read without the transcript. */
export type Want = {
  /** The first sentence answers the question. */
  first?: RegExp;
  /** An amount that must be said, with the words that give it its right meaning in the same sentence. */
  figure?: [amount: number, means: RegExp][];
  /** An amount that must not be said at all, such as pay in a month without pay. */
  never?: number[];
  say?: [RegExp, Thing, string][];
  not?: [RegExp, Thing, string][];
  /** A step they can take. */
  step?: RegExp;
  /** Says plainly what isn't known. */
  unknown?: RegExp;
  /** No reason may be given, because none is known. */
  noReason?: true;
};

export type Check = { of: Thing; is: string; ok: boolean };

const SENTENCE = /[^.!?।\n]+(?:[.!?।]+|\n|$)/g;
/** "Rs. 500" and "5.5%" hold a full stop that ends nothing. */
export const sentences = (say: string) => say.replace(/(\d)\.(\d)/g, '$1\u2024$2').replace(/\b(Rs|approx|no)\./gi, '$1\u2024').match(SENTENCE)?.map((s) => s.replaceAll('\u2024', '.').trim()).filter(Boolean) ?? [];
const has = (text: string, amount: number) => saidIn(text).some((x) => x.value === amount);
const REASON = /\b(?:because|since|due to|kyunki|kyonki|isliye|karan)\b|क्योंकि|इसलिए|कारण|म्हणून/i;
/** Marathi's तुम्ही, तुमचा and तुमच्या are the respectful ones. */
const RUDE = /\b(?:tum|tumhe|tumhara|tumhari|tumko|tera|teri|tujhe)\b|तुम(?!्ह|च)|(?<![\p{L}\p{M}])तू(?![\p{L}\p{M}])|तुझ/iu;
const SIGNED = /[-+−]\s?(?:₹|Rs)/i;

/**
 * `known` is everything the answer may quote: what they said, the month the model read and every result of the turn.
 * Without it the answer came from the phone alone, whose figures are its own.
 */
export function check(say: string, want: Want = {}, known?: string, native = false): Check[] {
  const out: Check[] = [];
  const add = (of: Thing, is: string, ok: boolean) => out.push({ of, is, ok });
  const lines = sentences(say);
  if (known !== undefined) {
    const all = new Set(saidIn(known).map((x) => x.value));
    const strange = saidIn(say).filter((x) => !isKnown(x, all)).map((x) => x.text);
    add('figures', strange.length ? `no figure of its own (${strange.join(', ')})` : 'no figure of its own', !strange.length);
  }
  for (const [amount, means] of want.figure ?? []) {
    const there = lines.filter((s) => has(s, amount));
    add('figures', `₹${amount} as ${means.source}` + (there.length ? '' : ' (missing)'), there.some((s) => means.test(s)));
  }
  for (const amount of want.never ?? []) add('figures', `never ₹${amount}`, !has(say, amount));
  add('figures', 'no plus or minus before an amount', !SIGNED.test(say));
  if (want.first) add('understood', `first sentence: ${want.first.source}`, want.first.test(lines[0] ?? ''));
  for (const [pattern, of, is] of want.say ?? []) add(of, is, pattern.test(say));
  for (const [pattern, of, is] of want.not ?? []) add(of, 'not: ' + is, !pattern.test(say));
  if (want.step) add('tip', `a step: ${want.step.source}`, want.step.test(say));
  if (want.unknown) add('understood', `admits: ${want.unknown.source}`, want.unknown.test(say));
  if (want.noReason) add('figures', 'no invented reason', !REASON.test(say));
  add('natural', 'respectful you', !RUDE.test(say));
  if (native) add('natural', 'in their own letters', [...say].filter((c) => /\p{Script=Devanagari}/u.test(c)).length > [...say].filter((c) => /[a-z]/i.test(c)).length);
  return out;
}

/** A fail on figures sinks the answer, whatever else it does well. */
export const sunk = (checks: Check[]) => checks.some((c) => c.of === 'figures' && !c.ok);

export const GST = 1.18;
/** In paise for a million tokens, as `PRICE.chat` in src/sarvam.ts, and for a thousand letters of language naming. */
export type Prices = { in: number; cached: number; out: number; language: number };
export type Usage = { prompt_tokens: number; completion_tokens: number; prompt_tokens_details?: { cached_tokens?: number | null } | null };

/** What a chat call really cost, in paise with GST. */
export function paid(usage: Usage, price: Prices) {
  const cached = usage.prompt_tokens_details?.cached_tokens ?? 0;
  return (((usage.prompt_tokens - cached) * price.in + cached * price.cached + usage.completion_tokens * price.out) / 1e6) * GST;
}

/** The most a chat call can cost, in paise with GST: a token is never more than a byte, and ours are mostly English at three letters each. */
export function atMost(body: string, maxTokens: number, price: Prices) {
  return ((new TextEncoder().encode(body).length / 3) * price.in + maxTokens * price.out) / 1e6 * GST;
}

/**
 * Holds the two limits. A call is let through only if its worst case still fits beside what is spent and what is in flight,
 * so the run stops before a limit and never on it.
 */
export class Purse {
  calls = 0;
  spent = 0;
  #held = 0;
  stopped?: string;
  readonly #mostCalls: number;
  readonly #mostPaise: number;
  constructor(mostCalls: number, mostRupees: number) { this.#mostCalls = mostCalls; this.#mostPaise = mostRupees * 100; }

  take(worst: number): boolean {
    if (this.stopped) return false;
    if (this.calls + 1 > this.#mostCalls) this.stopped = `the limit of ${this.#mostCalls} calls`;
    else if (this.spent + this.#held + worst > this.#mostPaise) this.stopped = `the limit of ₹${this.#mostPaise / 100}`;
    if (this.stopped) return false;
    this.calls++;
    this.#held += worst;
    return true;
  }
  /** `cost` is undefined when nobody said what it cost: a reply we couldn't read, or none at all. Then the worst is counted. */
  give(worst: number, cost: number | undefined) {
    this.#held -= worst;
    this.spent += cost ?? worst;
  }
  get rupees() { return this.spent / 100; }
}
