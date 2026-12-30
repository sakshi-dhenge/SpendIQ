import { leading, sameMoney, type Look } from '../../core/screen.ts';
import { keyOf, usual, type Spec } from './charts.ts';
import { numbersOf } from './numbers.ts';
import type { Card, Turn } from './types.ts';
import { ownSpec, type Wish } from './wishes.ts';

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
const leads = (card: Card, said: ReadonlySet<number>) => isLook(card) && card.drawn.as !== 'odd' && said.has(Math.round(leading(card.drawn)));
/** Whether the words say a number that it shows. A part has to be in what they say `first`: later on it is usually about something else. */
function isSaid(card: Card, text: string, said: ReadonlySet<number>, first = said): boolean {
  if (leads(card, said)) return true;
  // A large number that the words never mention would only puzzle them. "Most went on food" is told by one part of a split, and a
  // comparison by either side.
  if (isLook(card)) return (card.drawn.as === 'months' ? card.drawn.months : card.drawn.as === 'versus' ? card.drawn.slices : card.drawn.as === 'split' ? card.drawn.parts : []).some((x) => x.amount > 12 && first.has(Math.round(x.amount)));
  return [...numbersOf(text.match(/₹\s?[\d,]+/g) ?? [])].some((n) => said.has(n));
}
const same = (a: Card, b: Card) => a.id === b.id || (isLook(a) && isLook(b) && a.drawn.as !== 'repeats' && a.drawn.as !== 'odd' && b.drawn.as !== 'repeats' && b.drawn.as !== 'odd' && sameMoney(a.drawn.of, b.drawn.of));
export const isEmpty = (c: Card) => isLook(c) && 'count' in c.drawn && c.drawn.count === 0 && c.drawn.as !== 'sum';
/** Its lines are the advice itself, which the words already give. */
const repeatsWords = (c: Card) => c.is === 'answer' && c.a.open === '/ways';

/** `meant` when the model also said how to draw it: "on 11, 12 and 18 December" goes with a calendar and has no amount in it. */
export function picturesFor(say: string, chosen: Card[], ran: Ran[], picked?: Card, meant = false): Card[] {
  const said = numbersOf([say]);
  const first = numbersOf([say.trim().split(/(?<=[.।!?])\s|\n/)[0]]);
  // The bar of a goal belongs under an answer about it, and not under one that only comes to it in the end.
  const opening = numbersOf(say.trim().split(/(?<=[.।!?])\s+|\n+/).filter(Boolean).slice(0, 2));
  const amounts = [...numbersOf(say.match(/₹\s?\d[\d,]*/g) ?? [])].filter((n) => n > 12);
  /** A picture of other money than the sentence tells another story, however well it was chosen. Two of its amounts may stand in the words as one. */
  const holds = (text: string | undefined) => { if (text === undefined || !amounts.length) return true; const own = numbersOf([text]); return amounts.some((n) => own.has(n) || [...own].some((x) => x > 12 && x < n && own.has(n - x))); };
  const textOf = (c: Card) => ran.find((x) => x.card.id === c.id)?.text;
  // An earlier turn's result that is asked for again has no text here, and was chosen on purpose.
  const kept = chosen.filter((c) => c.is !== 'web' && !isEmpty(c) && !repeatsWords(c) && ((meant && isLook(c) && holds(textOf(c))) || c.is === 'shops' || c.is === 'done' || textOf(c) === undefined || (holds(textOf(c)) && isSaid(c, textOf(c)!, isLook(c) ? said : opening))));
  const drawn = (c: Card) => (isLook(c) ? !isEmpty(c) && CLEAR.includes(c.drawn.as) : c.is === 'answer' && !!c.a.bar && !c.a.plan);
  const mine = ran.filter(({ card, text }) => drawn(card) && isSaid(card, text, said, first))
    .map((x) => x.card).sort((a, b) => Number(leads(b, said)) - Number(leads(a, said)) || rank(a) - rank(b));
  const all = picked ? [picked] : kept.length ? kept : mine.slice(0, 1);
  return all.filter((c, i) => !all.slice(0, i).some((x) => same(x, c))).slice(0, MOST);
}
const rank = (c: Card) => (isLook(c) ? CLEAR.indexOf(c.drawn.as) : CLEAR.length);

/**
 * How the pictures of an answer are drawn. What the phone read in their own words comes first, and then what the model chose.
 * The picture that is on the page already, right above, isn't drawn a second time.
 */
export function drawnAs(cards: Card[], { wish, draw, mine: own, before }: { wish?: Wish; draw?: Spec; /** The phone put them there, and nobody chose a picture. */ mine: boolean; before?: Turn }): Card[] {
  const first = cards.find(isLook);
  return cards.map((card): Card => {
    // "Just the number" goes for a bar as much as for a chart.
    const said = wish?.draw ?? draw;
    if (!isLook(card)) return card.is === 'answer' && !first && said && (said.as === 'none' || said.by === 'budget') ? { ...card, draw: said } : card;
    const mine = card === first ? wish?.draw ?? draw : wish?.draw.as === 'none' ? wish.draw : undefined;
    const spec = mine ?? (own ? ownSpec(card) : undefined);
    const key = keyOf(spec ?? usual(card.drawn));
    const again = !mine && before?.cards.some((x) => isLook(x) && x.drawn.as === card.drawn.as && same(x, card) && keyOf(x.way ?? x.draw ?? usual(x.drawn)) === key);
    return again ? { ...card, draw: { as: 'none' } } : spec ? { ...card, draw: spec } : card;
  });
}
