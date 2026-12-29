import type { Form } from '../../ai/agent/charts.ts';
import type { Touch } from './figure.ts';

/*
 * From B to A, taken out when both are done:
 * 1. `<FigureView figure={Figure | Chart} ways={Way[]} way={key} onWay={(key) => …} …/>`: `ways` has the one on show too, always in the same order, at most five. Fewer than two, no button.
 * 2. FigureView draws the card, its title and the button for every picture, old and new. `payments` and `rows` get "All 12 payments" as their title when there are ways.
 * 3. `Mark.was` is new: the `before` amount written out. Give each mark with a `before` one.
 * 4. The words of the button are in `i18n/charts.ts`, which is mine: `wayCopy[lang].name[form]` has a name for each form if you want it for `Way.name`.
 * From A to B: `shownOf(cards, l, now, lang, say)` in figure.ts gives `{ figure, way, ways }` for each card, and `changedTo(card, key, …)` the card after a choice; `Answer.tsx` hands them over (I do that).
 * `Way.name` says the step ("By place") when two ways have the same form, and is empty otherwise: use `wayCopy[lang].name[form]` then.
 * 5. A figure `columns` is drawn by Bars from now on, so send either. `rows` and long lists fold by themselves.
 */

/**
 * Chanakya's charts, as plain data. `figure.ts` works out every number and `charts/` only draws them. Sizes are in the measure of the chart, and `right` is
 * the same amount written for a person.
 */

/** What she may ask for. The catalogue has every form and when it fits. */
export type { Axis, Form, Spec } from '../../ai/agent/charts.ts';

export type Piece = Touch & { key: string; size: number; colour: string };
/** One bar or one slice. */
export type Mark = Touch & {
  key: string; /** Where there is little room. */ short: string; size: number;
  /** A budget's own colour and picture. Without a colour it takes the chart's. */ colour?: string; icon?: string;
  /** How far an unfinished month may still go. */ soft?: number;
  /** What it was before, for two bars beside each other. */ before?: number; /** The same, written out. */ was?: string;
  /** Everything too small for its own bar. */ rest?: true;
  /** They add up to `size`. */ pieces?: Piece[];
};
export type Chart =
  /** Upright for steps of time in their order, lying for places and budgets, the largest first. `most` is a full bar, and a larger one is drawn cut. `mark` is the one that carries its amount. */
  | { is: 'bars'; title: string; lie: boolean; bars: Mark[]; mark: number; most: number; colour: string; usual?: { size: number; text: string }; /** The names of now and before, when bars have a `before`. */ sides?: [string, string]; /** The names of the pieces, when bars have them. */ kinds?: { key: string; name: string; colour: string }[] }
  /** One to four lines over the same steps. A step nobody saw has no point. */
  | { is: 'lines'; title: string; steps: { key: string; name: string; short: string }[]; lines: { key: string; name: string; colour: string; points: ((Touch & { size: number }) | undefined)[] }[]; mark: number; most: number; /** The last step isn't over, so the way to it is dashed. */ open?: true }
  /** A few names down and a few steps across. `heads` are the columns, and the last cell of a row may be its sum. */
  | { is: 'table'; title: string; heads: string[]; rows: { key: string; name: string; icon?: string; cells: (Touch & { size: number })[]; /** The sums at the foot. */ foot?: true }[]; /** The cell that says the title. */ mark?: [row: number, cell: number] }
  /** Two to six slices, the largest first, with their names and shares beside it. */
  | { is: 'pie'; title: string; slices: Mark[]; all: string; share: string };

/** The other ways the same money can be shown, for "Show it another way". */
export type Way = { key: string; form: Form; name: string };
