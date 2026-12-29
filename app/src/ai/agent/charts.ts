import type { Drawn } from '../../core/screen.ts';

/**
 * Every way money can be drawn, and when each one fits. This is its only home: the tool the model reads, the check on what it asks for
 * and the choice of other forms are made from it. A new form is one entry here, its numbers in `features/talk/fit.ts` and one drawing.
 */

export type Form = 'bars' | 'line' | 'parts' | 'pie' | 'table' | 'calendar' | 'steps' | 'list' | 'none';
export type Axis = 'month' | 'week' | 'day' | 'weekday' | 'hour' | 'budget' | 'place';
/** How to show some money. The phone checks that it fits, and fills in what is left open. */
export type Spec = { as: Form; by?: Axis; /** A second step: pieces of a bar, a line for each, or the columns of a table. */ split?: Axis; against?: 'last_month'; top?: number; measure?: 'count' | 'average'; /** The one the question names. */ mark?: string };

/** Steps of time, and what money went on. */
export const TIMES = ['month', 'week', 'day', 'weekday', 'hour'] as const satisfies readonly Axis[];
export const THINGS = ['budget', 'place'] as const satisfies readonly Axis[];
export const AXES: readonly Axis[] = [...TIMES, ...THINGS];

type Entry = {
  /** One line for the model. */ when: string;
  /** What it can be drawn by, the usual one first. None when the form has its own. */ by: readonly Axis[];
  /** Whether a second step can stand inside it. */ split?: true;
};
export const FORMS: Record<Form, Entry> = {
  bars: { when: 'amounts to compare: month on month, weekdays, hours, the largest places, or two things without by', by: ['month', 'week', 'day', 'weekday', 'hour', 'budget', 'place'], split: true },
  line: { when: 'pace: day by day against last_month', by: ['day', 'month', 'week'], split: true },
  parts: { when: 'where it went, shares of one total', by: ['budget', 'place'] },
  pie: { when: 'only when they say pie', by: ['budget', 'place'] },
  table: { when: 'they say table, or several things across several months', by: ['budget', 'place', 'month', 'week', 'day', 'weekday', 'hour'], split: true },
  calendar: { when: 'which dates', by: ['day'] },
  steps: { when: 'why it went up or down', by: [] },
  list: { when: 'the payments themselves', by: [] },
  none: { when: 'one number, yes or no, advice, meanings', by: [] },
};
export const FORM_NAMES = Object.keys(FORMS) as Form[];

/** What the model reads of it: one line for each form. */
export const formLines = () => FORM_NAMES.map((k) => `${k}: ${FORMS[k].when}`).join('. ') + '.';

/** Names a model or a person has for the same thing. */
const ALIKE: Record<string, Form> = { bar: 'bars', columns: 'bars', column: 'bars', lines: 'line', share: 'parts', shares: 'parts', stacked: 'parts', donut: 'pie', ring: 'pie', payments: 'list', change: 'steps', waterfall: 'steps' };
const AXIS_ALIKE: Record<string, Axis> = { months: 'month', weeks: 'week', date: 'day', days: 'day', weekdays: 'weekday', time: 'hour', hours: 'hour', category: 'budget', budgets: 'budget', shop: 'place', merchant: 'place', places: 'place' };
const oneOf = <T extends string>(all: readonly T[], alike: Record<string, T>, x: unknown): T | undefined => { const k = typeof x === 'string' ? x.trim().toLowerCase() : ''; return all.includes(k as T) ? (k as T) : Object.hasOwn(alike, k) ? alike[k] : undefined; };

/** Puts right what was written nearly right and leaves out what makes no sense, so a wrong word in a chart never costs a round. Nothing when no form is left. */
export function readSpec(raw: unknown): Spec | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const x = raw as Record<string, unknown>;
  const as = oneOf(FORM_NAMES, ALIKE, x.as);
  if (!as) return undefined;
  const form = FORMS[as];
  const said = oneOf(AXES, AXIS_ALIKE, x.by);
  const by = said && form.by.includes(said) ? said : undefined;
  const split = form.split ? oneOf(AXES, AXIS_ALIKE, x.split ?? x.across) : undefined;
  const top = typeof x.top === 'number' && Number.isInteger(x.top) && x.top > 1 ? Math.min(x.top, 12) : undefined;
  return {
    as, ...(by && { by }), ...(split && split !== by && { split }), ...(x.against === 'last_month' && { against: 'last_month' as const }), ...(top && { top }),
    ...((x.measure === 'count' || x.measure === 'average') && { measure: x.measure }), ...(typeof x.mark === 'string' && x.mark.trim() && { mark: x.mark.trim().slice(0, 40) }),
  };
}

type About = { /** One budget or shop, so splitting it by budget says nothing. */ narrow: boolean; two: boolean };
/** What a spec leaves open, filled in for the money it is about. */
export function filled(s: Spec, d: Drawn, { narrow, two }: About): Spec {
  const form = FORMS[s.as];
  const own: Axis | undefined = d.as === 'months' ? 'month' : d.as === 'split' ? d.by : undefined;
  const thing = narrow ? 'place' : 'budget';
  if (d.as === 'versus' && s.as === 'bars' && !s.by) return s;
  let by = s.by ?? (own && form.by.includes(own) ? own : s.as === 'line' || s.as === 'calendar' ? form.by[0] : form.by.length ? thing : undefined);
  if (by === 'budget' && narrow && !two) by = 'place';
  const split = s.split === 'budget' && narrow ? 'place' : s.split;
  // A pair says how two things differ, so it can't be cut a second way.
  return { ...s, ...(by && { by }), ...(split && split !== by && !two ? { split } : { split: undefined }) };
}

/** What the phone draws when nobody said how: the form that fits this kind of result. */
export function usual(d: Drawn, two = false): Spec {
  const show = 'show' in d && d.show ? { measure: d.show === 'times' ? ('count' as const) : d.show } : {};
  switch (d.as) {
    case 'split': return d.by === 'day' ? { as: 'calendar', by: 'day', ...show } : { as: d.by === 'budget' || d.by === 'place' ? 'parts' : 'bars', by: d.by, ...show };
    case 'months': return { as: 'bars', by: 'month' };
    case 'versus': return { as: two ? 'bars' : 'steps', ...show };
    case 'list': return { as: 'list' };
    case 'total': case 'forecast': return { as: 'line', by: 'day', against: 'last_month', ...show };
    default: return { as: 'none' };
  }
}

/** Other forms for the same money, the best first. They answer the same question, so the steps stay what they were. */
export function others(s: Spec, d: Drawn, { narrow, two }: About): Spec[] {
  // The last five payments are only themselves.
  if (d.as === 'list' && d.top) return [];
  const m = s.measure && { measure: s.measure };
  const top = s.top && { top: s.top };
  const thing: Axis = narrow ? 'place' : 'budget';
  if (two) return [{ as: 'bars', ...m }, { as: 'line', by: 'month', ...m }, { as: 'table', by: 'month', ...m }, { as: 'bars', by: 'month', ...m }];
  const by = s.by;
  if (s.as === 'steps' || d.as === 'versus' || (s.against && s.as !== 'line')) return [{ as: 'steps', ...m }, { as: 'bars', by: thing, against: 'last_month', ...m }, { as: 'table', by: thing, against: 'last_month', ...m }, { as: 'line', by: 'day', against: 'last_month' }];
  if (by === 'month' || by === 'week') return [{ as: 'bars', by, ...m, ...top }, { as: 'line', by, ...m, ...top }, { as: 'table', by, ...top }, { as: 'bars', by, split: thing, ...m, ...top }];
  if (by === 'weekday' || by === 'hour') return [{ as: 'bars', by, ...m }, { as: 'table', by }, { as: 'calendar', by: 'day', ...m }];
  if (by === 'day' || s.as === 'list') return [...(s.as === 'list' ? [s] : []), { as: 'line', by: 'day', against: 'last_month' }, { as: 'calendar', by: 'day', ...m }, { as: 'bars', by: 'week', ...m }, { as: 'parts', by: thing, ...m }, { as: 'list' }];
  const of = by ?? thing;
  return [{ as: 'parts', by: of, ...m }, { as: 'bars', by: of, ...m, ...top }, { as: 'pie', by: of, ...m }, { as: 'table', by: of, ...top }, { as: 'table', by: of, split: 'month', ...top }];
}

/** One name for one picture. */
export const keyOf = (s: Spec) => [s.as, s.by, s.split && `x${s.split}`, s.against && 'last', s.top, s.measure].filter(Boolean).join('.');
