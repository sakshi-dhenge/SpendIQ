import type { Card, Turn } from '../../ai/agent/types.ts';
import type { Span } from '../../ai/agent/words.ts';

const AMOUNT = /₹\s?\d(?:[\d,]*\d)?(?:\.\d+)?/g;
/** Words that belong to the number before them: "₹2 lakh". */
const SIZE = /^(?:lakh|crore|k\b|लाख|करोड़|कोटी)/i;
/** A sentence longer than this takes more than two lines, and is set a step smaller. */
const LONG = 52;

export type Lead = { /** It leads alone, and `spans` go on under it. */ amount?: string; tone: 'plain' | 'saved' | 'over'; /** The card it opens. */ card?: string; spans: Span[]; long: boolean };

/** Kept, over or neither, as the answer it came from says it. */
function toneOf(amount: string, cards: Card[]): Lead['tone'] {
  const a = cards.flatMap((x) => (x.is === 'answer' && x.a.headline.includes(amount) ? [x.a] : []))[0];
  if (!a) return 'plain';
  if (a.bar?.some((x) => x.is === 'over' && x.text.includes(amount))) return 'over';
  return a.ways || a.tone === 'saved' ? 'saved' : 'plain';
}

/**
 * What stands largest in an answer. An amount leads alone only when his first sentence begins with it, so the words under it
 * read on in any language. It has to be the only amount in there and one we can prove. Otherwise the sentence itself leads.
 */
export function leadOf(turn: Pick<Turn, 'by' | 'cards' | 'links'>, first: Span[]): Lead {
  const all = first.map((x) => x.text).join('');
  const whole: Lead = { tone: 'plain', spans: [{ text: all }], long: all.length > LONG };
  const found = all.match(AMOUNT) ?? [];
  const [amount] = found;
  if (!amount || found.length !== 1 || !all.startsWith(amount)) return whole;
  const rest = all.slice(amount.length);
  const card = turn.links?.[amount];
  if (!/^\s+[\p{L}]/u.test(rest) || SIZE.test(rest.trim()) || (turn.by === 'ai' && !card)) return whole;
  return { amount, tone: toneOf(amount, turn.cards), ...(card && { card }), spans: [{ text: rest.trim() }], long: false };
}
