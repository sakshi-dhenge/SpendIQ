import { bookOf } from '../../core/book.ts';
import type { Drawn, Look } from '../../core/screen.ts';
import { asksSplit } from '../../core/sum.ts';
import { digits, spelled } from '../../core/when.ts';
import type { Lang } from '../../core/types.ts';
import { brandIn } from '../../core/where.ts';
import { agentCopy } from '../../i18n/agent.ts';
import { guessCategory, numberWord, saidPrices, tokens } from '../../services/parse.ts';
import type { World } from './context.ts';
import { phoneReads, type Read } from './phone.ts';
import { workOutTool } from './tools/workOut.ts';
import type { Turn } from './types.ts';

/**
 * What a short second question leaves unsaid, taken from the card before it: "make it five", "we also paid 90 for delivery",
 * "no, the ride before that", "and for Swiggy?", "no, the auto was 80".
 */

const LONGEST = 10;
const FEE = /\b(?:delivery|tip|tax|gst|fees?|charges?|parking|toll|service)\b|डिली?व्?ह?री|डिलिव्हरी|टिप|टैक्स|टॅक्स|पार्किंग|टोल/i;
const MORE = /\b(?:plus|also|extra|more|too|add|aur|bhi|ani|aani)\b|और|भी|आणि|आणखी|पण/i;
const US = /\b(?:we|us|hum\w*|aa?mhi)\b|हम|आम्ही/i;
const BEFORE = /\b(?:before|previous|earlier) (?:that|it|this|one|ride|order|trip|payment|bill)\b|\b(?:the|one|ride|order) before\b|\b(?:usse|uske|us ?se) pehle|\bpehle ?wal[aei]\b|(?:उससे|उसके|इससे) पहले|पहले ?वाल|त्याआधी|आधीच/i;
const PEOPLE = /\b(?:people|persons?|of us|friends?|ways|logo?n?|jann?|jane|dosto?n?|make it|we (?:are|were))\b|लोग|जण|दोस्त|मित्र|मैत्रिण/i;
const OTHERS = /\b(?:friends?|others?|dosto?n?)\b|दोस्त|मित्र|मैत्रिण/i;
const NO = /^\s*(?:no|nope|nahi\w*|nahin|sorry|actually|arre)(?![\p{L}\p{M}])|^\s*(?:नहीं|नाही|नको|अरे)|\b(?:it|that) was\b/iu;
const WAS = /\b(?:was|tha|thi|the|hot[aei]|hoti)\b|(?:^|\s)(?:था|थी|थे|होता|होती|होते)(?=\s|[.।]|$)/i;

const short = (heard: string, most: number) => heard.trim().split(/\s+/).length <= most;
type Split = Extract<Drawn, { as: 'sum' }>;
const splitOf = (t: Turn | undefined) => t?.cards.flatMap((c) => (c.is === 'look' && c.drawn.as === 'sum' && c.drawn.split ? [c.drawn as Split & { split: NonNullable<Split['split']> }] : []))[0];
/** "Five people" and "of us" count everyone. "With four friends" leaves out the one who asks. */
function countIn(heard: string): number | undefined {
  const n = tokens(spelled(digits(heard))).map((w) => (/^\d{1,2}$/.test(w) ? Number(w) : numberWord(w))).find((x) => x !== undefined && x > 1 && x <= 12);
  return n && (OTHERS.test(heard) && !/\bof us\b|\bin all\b/i.test(heard) ? n + 1 : n);
}

/** The bill on the screen, shared again with one thing changed: how many they are, what it came to, or which payment it was. */
export function splitAgain(heard: string, before: Turn | undefined, l: World, lang: Lang): Read[] | undefined {
  const card = splitOf(before);
  if (!card || !short(heard, LONGEST) || brandIn(heard)) return undefined;
  const { people, total, what, on } = card.split;
  const id = card.ids.length === 1 ? card.ids[0] : undefined;
  const [price, other] = saidPrices(heard).filter((n) => n > 12);
  const share = (sum: string, of = { ...(what && { what }), ...(on && { on }) }): Read => {
    const args = { what: 'sum' as const, sum, title: agentCopy[lang].each, unit: 'rupees' as const };
    // The whole of the bill was on the card, so it is known whatever the words said.
    return { name: 'work_out', args, run: (ctx) => { if (sum.startsWith('{')) args.sum = sum.replace('{}', `{${[...ctx.talk.values.keys()].at(-1)}}`); return workOutTool.run(args as never, { ...ctx, known: new Set([...ctx.known, total]), shares: of }); } };
  };
  const one = (payment: string, n: number): Read[] => {
    const look: Look = { as: 'picked', title: what ?? agentCopy[lang].each, ids: [payment] };
    return [phoneReads({ looks: [look] }, heard)[0], share(`{}/${n}`)];
  };
  if (price) {
    if (other || asksSplit(heard)) return undefined;
    const fee = FEE.exec(heard)?.[0].toLowerCase();
    // The card then says "Uber + parking", because the whole sum isn't for the ride any more.
    if (fee || (MORE.test(heard) && US.test(heard))) return [share(`(${total}+${price})/${people}`, { ...(what && { what: fee ? `${what} + ${fee}` : what }), ...(on && { on }) })];
    return NO.test(heard) && !guessCategory(heard, l.categories) ? [share(`${price}/${people}`)] : undefined;
  }
  if (BEFORE.test(heard)) {
    const { byId, rows } = bookOf(l.spends);
    const now = id && byId.get(id);
    const last = now ? rows.filter((e) => e.paid && e.key === now.key && e.ts < now.ts).sort((a, b) => b.ts - a.ts)[0] : undefined;
    return last && one(last.s.id, people);
  }
  const n = PEOPLE.test(heard) || asksSplit(heard) ? countIn(heard) : undefined;
  return n ? (id ? one(id, n) : [share(`${total}/${n}`)]) : undefined;
}

/** "And for Swiggy?" names a place and asks nothing itself, so it asks what was asked before it. */
const NAMES = /^\s*(?:and|or|what about|how about|aur|ani|phir|और|आणि|या)(?=\s)|^\s*(?:for|on|at)\s/i;
const namesOnly = (heard: string) => short(heard, 6) && NAMES.test(heard) && !!brandIn(heard) && !saidPrices(heard).length;
export const askedBefore = (heard: string, turns: Turn[]): string | undefined => (namesOnly(heard) ? turns.findLast((t) => t.heard && !namesOnly(t.heard))?.heard : undefined);

/** "No, the auto was 80", said right after it was added as 60. */
export function amendIn(heard: string, before: Turn | undefined, l: World): { id: string; amount: number } | undefined {
  const done = before?.cards.some((c) => c.is === 'done' && !!c.undo);
  const ids = done ? before!.cards.flatMap((c) => (c.is === 'look' && c.look.as === 'picked' ? c.look.ids : [])) : [];
  const [amount, other] = saidPrices(heard);
  if (!ids.length || !amount || other || !short(heard, 8) || /[?？]/.test(heard) || !(NO.test(heard) || WAS.test(heard))) return undefined;
  const { byId } = bookOf(l.spends);
  const budget = guessCategory(heard, l.categories);
  const said = heard.toLowerCase();
  const named = ids.filter((id) => { const s = byId.get(id)?.s; return s && said.includes(s.merchant.toLowerCase()); });
  const fit = named.length ? named : budget ? ids.filter((id) => byId.get(id)?.s.categoryId === budget) : ids;
  return fit.length === 1 && byId.has(fit[0]) ? { id: fit[0], amount } : undefined;
}
