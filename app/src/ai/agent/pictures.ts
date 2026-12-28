import { leading, sameMoney, type Look } from '../../core/screen.ts';
import { numbersOf } from './numbers.ts';
import type { Card } from './types.ts';

/**
 * Which results are drawn under an answer. The words lead, so a picture is there only when they say its number, and the same
 * money is never drawn twice. When the model named none, the phone adds the look the words rest on.
 */

/** The clearest picture first, when several hold what was said. */
const CLEAR: Look['as'][] = ['split', 'versus', 'months', 'list', 'repeats', 'forecast', 'total'];
const MOST = 2;
type Ran = { card: Card; text: string };

const isLook = (c: Card): c is Extract<Card, { is: 'look' }> => c.is === 'look';
/** Whether the words say its main number. */
function isSaid(card: Card, text: string, said: ReadonlySet<number>): boolean {
  if (isLook(card) && card.drawn.as !== 'odd' && said.has(Math.round(leading(card.drawn)))) return true;
  // A large number that the words never mention would only puzzle them. A comparison may be told by either side of it.
  if (isLook(card)) return card.drawn.as === 'versus' && card.drawn.slices.some((s) => s.amount > 12 && said.has(Math.round(s.amount)));
  return [...numbersOf(text.match(/₹\s?[\d,]+/g) ?? [])].some((n) => said.has(n));
}
const same = (a: Card, b: Card) => a.id === b.id || (isLook(a) && isLook(b) && a.drawn.as !== 'repeats' && a.drawn.as !== 'odd' && b.drawn.as !== 'repeats' && b.drawn.as !== 'odd' && sameMoney(a.drawn.of, b.drawn.of));
const isEmpty = (c: Card) => isLook(c) && 'count' in c.drawn && c.drawn.count === 0 && c.drawn.as !== 'sum';
/** Its lines are the advice itself, which the words already give. */
const repeatsWords = (c: Card) => c.is === 'answer' && c.a.open === '/ways';

export function picturesFor(say: string, chosen: Card[], ran: Ran[], picked?: Card): Card[] {
  const said = numbersOf([say]);
  const textOf = (c: Card) => ran.find((x) => x.card.id === c.id)?.text;
  // An earlier turn's result that is asked for again has no text here, and was chosen on purpose.
  const kept = chosen.filter((c) => c.is !== 'web' && !isEmpty(c) && !repeatsWords(c) && (c.is === 'shops' || c.is === 'done' || textOf(c) === undefined || isSaid(c, textOf(c)!, said)));
  const drawn = (c: Card) => (isLook(c) ? !isEmpty(c) && CLEAR.includes(c.drawn.as) : c.is === 'answer' && !!c.a.bar && !c.a.plan);
  const mine = ran.filter(({ card, text }) => drawn(card) && isSaid(card, text, said))
    .map((x) => x.card).sort((a, b) => rank(a) - rank(b));
  const all = picked ? [picked] : kept.length ? kept : mine.slice(0, 1);
  return all.filter((c, i) => !all.slice(0, i).some((x) => same(x, c))).slice(0, MOST);
}
const rank = (c: Card) => (isLook(c) ? CLEAR.indexOf(c.drawn.as) : CLEAR.length);
