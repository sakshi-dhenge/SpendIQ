import type { Touch } from './figure.ts';

/**
 * Chanakya's charts, as plain data. `figure.ts` works out every number and `charts/` only draws them. Sizes are in the measure of the chart, and `right` is
 * the same amount written for a person.
 */

/** What she may ask for. The phone checks that it fits the money, and fills it in. */
export type Form = 'bars' | 'line' | 'parts' | 'pie' | 'table' | 'calendar' | 'steps' | 'list' | 'none';
export type Axis = 'month' | 'week' | 'day' | 'weekday' | 'hour' | 'budget' | 'place';
export type Spec = { as: Form; by?: Axis; /** A second step: pieces of a bar, a line for each, or the columns of a table. */ split?: Axis; against?: 'last_month'; top?: number; measure?: 'count' | 'average'; /** The one the question names. */ mark?: string };

export type Piece = Touch & { key: string; size: number; colour: string };
/** One bar or one slice. */
export type Mark = Touch & {
  key: string; /** Where there is little room. */ short: string; size: number;
  /** A budget's own colour and picture. Without a colour it takes the chart's. */ colour?: string; icon?: string;
  /** How far an unfinished month may still go. */ soft?: number;
  /** What it was before, for two bars beside each other. */ before?: number;
  /** Everything too small for its own bar. */ rest?: true;
  /** They add up to `size`. */ pieces?: Piece[];
};
export type Chart =
  /** Upright for steps of time in their order, lying for places and budgets, the largest first. `most` is a full bar, and a larger one is drawn cut. `mark` is the one that carries its amount. */
  | { is: 'bars'; title: string; lie: boolean; bars: Mark[]; mark: number; most: number; colour: string; usual?: { size: number; text: string }; /** The names of now and before, when bars have a `before`. */ sides?: [string, string]; /** The names of the pieces, when bars have them. */ kinds?: { key: string; name: string; colour: string }[] }
  /** One to four lines over the same steps. A step nobody saw has no point. */
  | { is: 'lines'; title: string; steps: { key: string; name: string; short: string }[]; lines: { key: string; name: string; colour: string; points: ((Touch & { size: number }) | undefined)[] }[]; mark: number; most: number }
  /** A few names down and a few steps across. `heads` are the columns, and the last cell of a row may be its sum. */
  | { is: 'table'; title: string; heads: string[]; rows: { key: string; name: string; icon?: string; cells: (Touch & { size: number })[]; /** The sums at the foot. */ foot?: true }[]; /** The cell that says the title. */ mark?: [row: number, cell: number] }
  /** Two to six slices, the largest first, with their names and shares beside it. */
  | { is: 'pie'; title: string; slices: Mark[]; all: string; share: string };

/** The other ways the same money can be shown, for "Show it another way". */
export type Way = { key: string; form: Form; name: string };
