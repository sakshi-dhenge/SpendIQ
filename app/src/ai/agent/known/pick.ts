import { ideasIn } from './ideas.ts';
import { isOld, REFS, type Ref } from './refs.ts';

/**
 * Chooses the entries that help with a question: none, or up to three. No model and no network, in about a millisecond. Nothing is the
 * usual answer, because an entry that doesn't fit pulls his words away from what was asked.
 */

/** What is known about the month and changes what a question is about. "How do I manage?" means one thing when money is short. */
export type MonthNow = { short?: boolean };
export type Picked = {
  refs: Ref[];
  /** They fit, but are past their day. They aren't told: they become a search. */
  old: Ref[];
};

const MOST = 3;
/** About 240 tokens of English. */
export const MOST_TEXT = 960;

/**
 * Their own figures, which the phone knows: "how much is my card bill", "kitna kharch hua". A question about a rule has other words in it, and
 * those bring the entry back.
 */
const OWN = /\b(?:how much|how many|show|list|total|when|which|what)\b.*\b(?:did i|have i|do i (?:have|spend|pay|owe)|i (?:spent|paid|spend)|is my|are my|was my|my (?:\w+ ){0,3}(?:bills?|dues?|spends?|spending|expenses?|payments?|balance|emis?|loans?|subscriptions?|orders?|total))\b|\b(?:mera|meri|mere|maine|maza|majha|majhi|majhe|mazi|mi)\b.*\b(?:kitn[aei]|kiti|kab|kadhi|dikhao|dikha|dakhav\w*|batao kitna|total)\b|\b(?:kitn[aei]|kiti)\b.*\b(?:kharch\w*|khar[ck]h?a?|spent|gay[ae]|gaya|zala|jhala|bacha hai|bache hain|baaki|baki|balance)\b/i;
/** What makes it more than their own figure. */
const MORE = new Set(['minimum', 'cant', 'late', 'missed', 'fraud', 'failed', 'wrongperson', 'why', 'rule', 'stopped', 'stop', 'forgot', 'nocost', 'rid', 'limituse', 'meaning', 'reserve', 'budgetrule', 'emergency', 'compensation', 'liable', 'withdraw', 'break', 'cashout', 'first', 'high', 'notgot', 'unknown', 'twice', 'charge', 'early', 'foreclose', 'save', 'gap', 'jobloss', 'back', 'safe', 'wrongcharge', 'nopay']);

/** They ask for a figure of their own month, and for nothing an entry could add. */
export const isOwn = (heard: string, found: ReadonlyMap<string, number>) => OWN.test(heard) && ![...found.keys()].some((x) => MORE.has(x));

const THEY_FAIL = /\b(?:i|we|main|mai|hum|mi|mee)\b(?: \w+){0,2} fail\w*|मैं(?: \S+){0,2} फ़?ेल|मी(?: \S+){0,2} फेल/i;
const plansOf = (refs: readonly Ref[]) => refs.flatMap((ref) => ref.asks.map((ask) => ({ ref, broad: ask.startsWith('?'), ideas: ask.replace('?', '').split(' ') })));
const PLANS = plansOf(REFS);

/** `heard` in their words and any of the three languages. */
export function pick(heard: string, today: string, month: MonthNow = {}, refs: readonly Ref[] = REFS): Picked {
  const plans = refs === REFS ? PLANS : plansOf(refs);
  const found = ideasIn(heard);
  // "What if I fail?" is about them, and no payment that went wrong.
  if (THEY_FAIL.test(heard)) found.delete('failed');
  // "Save tax" isn't about putting money by.
  if (found.has('tax')) found.delete('habit');
  if (month.short) found.set('~short', 0);
  const none: Picked = { refs: [], old: [] };
  if (!found.size || isOwn(heard, found)) return none;
  const scores = new Map<Ref, number>();
  for (const { ref, ideas, broad } of plans) {
    if (!ideas.every((x) => found.has(x))) continue;
    // The largest set of ideas decides, and another way of asking for the same entry only breaks a tie.
    const best = scores.get(ref) ?? 0;
    scores.set(ref, Math.max(best, broad ? 0.5 : ideas.length) + 0.1);
  }
  const top = Math.max(0, ...scores.values());
  const best = [...scores].filter(([, n]) => n >= (top < 1 ? 0 : Math.floor(top))).sort((a, b) => b[1] - a[1]).slice(0, MOST).map(([r]) => r);
  return { refs: best.filter((r) => !isOld(r, today)), old: best.filter((r) => isOld(r, today)) };
}

const lineOf = (r: Ref, whole: boolean) => `${r.id} (${r.source.name.split(',')[0]}, read ${r.read}): ${r.fact} Do: ${r.step}${whole ? ` Mind: ${r.careful}` : ''}`;
/** What the model reads, never longer than `MOST_TEXT`. The first entry comes whole. The others are shortened, or left out, when there is no room. */
export function toldOf(refs: readonly Ref[], most = MOST_TEXT): string {
  let text = '';
  for (const r of refs) {
    const line = [lineOf(r, true), lineOf(r, false)].find((x) => text.length + x.length + 1 <= most);
    if (line) text += (text && '\n') + line;
  }
  return text;
}
