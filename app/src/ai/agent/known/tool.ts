import { bookOf } from '../../../core/book.ts';
import { dayKey } from '../../../core/money.ts';
import type { Made, Tool, ToolCtx } from '../context.ts';
import { knownFor } from './ask.ts';
import type { MonthNow } from './pick.ts';

/**
 * The prepared facts, in two ways. The phone picks from their own words before the model is asked. When it picked nothing, or the wrong
 * thing, the model asks by itself, in plain English, which the picker reads best. Finding nothing never ends an answer.
 */

export type KnownArgs = { about: string };
export const NOTHING = 'Nothing prepared for this. That is no reason to stop: say what holds in general, without a figure or a date. For a figure, a rule, or anything new or with a name, call web first.';

/** Nothing they paid is put into a search from here, whoever it is. */
const paidIn = ({ l }: Pick<ToolCtx, 'l'>) => {
  const words = new Set(bookOf(l.spends).rows.flatMap((e) => e.key.split(' ')));
  return (word: string) => words.has(word);
};
type From = Pick<ToolCtx, 'l' | 'now'>;

/** What the phone looks up first. `args` say what was found and none of their words. Undefined when there is nothing to add. */
export function knownFirst(heard: string, ctx: From, month?: MonthNow): { args: KnownArgs; made: Made } | undefined {
  const k = knownFor(heard, { today: dayKey(ctx.now), hidden: paidIn(ctx), month });
  return k && { args: { about: k.refs.map((r) => r.id.replace(/-/g, ' ')).join(', ') || k.ask!.query }, made: { text: k.text } };
}

export const known: Pick<Tool, 'run'> = {
  async run({ about }: KnownArgs, ctx) {
    return { text: knownFor(about, { today: dayKey(ctx.now), hidden: paidIn(ctx) })?.text ?? NOTHING };
  },
};
