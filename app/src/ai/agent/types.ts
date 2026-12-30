import type { AskAnswer } from '../../core/ask.ts';
import type { Drawn, Look } from '../../core/screen.ts';
import type { ShopJob, ShopResult } from '../../core/shopping.ts';
import type { Lang } from '../../core/types.ts';
import type { Tell } from '../../core/about.ts';
import type { Spec } from './charts.ts';
import type { Fact } from './meaning.ts';
import type { Brief, Out } from '../wire.ts';

/**
 * Chanakya as an agent. The model chooses tools, the phone runs them, and it goes round until the model calls `answer`.
 * What the model reads is in `Request` and `Result`. What the person sees is in `Turn` and `Card`. Nothing else is shared
 * between the server, the tools and the screen.
 */

/** Every tool but `answer`, which ends a turn. The phone runs all of them. `web` and `shops` ask our server for it. */
export const TOOLS = ['find', 'read', 'ahead', 'month', 'calc', 'look', 'work_out', 'status', 'known', 'shops', 'web', 'do'] as const;
export type ToolName = (typeof TOOLS)[number];

/** The kinds of questions he knows. What is special about each is on the server, in `skills.ts`. */
export const KINDS = ['fact', 'why', 'afford', 'plan', 'goal', 'save', 'doubt', 'dispute', 'choose', 'learn', 'invest', 'fraud', 'stolen', 'feeling', 'do', 'cannot', 'chat', 'other'] as const;
export type Kind = (typeof KINDS)[number];
/** A question as it was understood before anything of theirs was read: whole and in English, its kind, and what to look up. */
export type Prepared = { question?: string; kind?: Kind; /** The language of words in English letters. */ typed?: Lang; /** The sum it takes, in words, when no look-up gives the number. */ sum?: string; looks: Omit<Call, 'id'>[] };

/* Between the phone and our server. */

/** `id` is ours, "c1", "c2" and so on through a conversation. It is also how the answer names what to show. */
export type Call = { id: string; name: ToolName; args: unknown };
/** What a tool found, as a few short lines with every amount written out. Names in it are masked. */
export type Result = { id: string; text: string };
export type Step = { calls: Call[]; results: Result[] };
/** An earlier question: what they said, what he answered, and the results he had, cut short. */
export type Before = { heard: string; say: string; saw?: Result[] };
export type Request = {
  heard: string;
  lang: Lang;
  brief: Brief;
  before?: Before[];
  /** What was done for this question so far. The phone may put its own first look here before the model is asked. */
  steps: Step[];
  /** No more tools: it has to answer with what it has. */
  last?: true;
  /** Asked before, and what came couldn't stand. The same request would only bring the same words. */
  again?: true;
  /** What a question in English letters is typed in, once the server has said so. `lang` is English then. */
  typed?: Lang;
  /** The question as one complete English sentence, with what it takes from the talk before it. */
  full?: string;
  /** What kind of question it is, as it was understood before anything was looked up. */
  kind?: Kind;
  /** The sum it takes, in words: "(rent + EMI) x 6 months". It is worked out by the calculator, and never in his head. */
  sum?: string;
};
export type Final = {
  /**
   * The whole answer, as `words.ts` reads it: the answer first, then what it rests on or what to do, in short paragraphs or a
   * short list. Every number in it has to be in a result, the brief or their words.
   */
  say: string;
  /** The results to draw under it, by id. Usually one, and none when the words are enough. */
  show: string[];
  /** How to draw the first of them. */
  draw?: Spec;
  /** Out of the rows of one result: the ones that answer it, by number, and what they are. */
  pick?: { id: string; rows: number[]; title: string };
  /** What they may want to ask next, in their words. Three at most. */
  next?: string[];
  told?: Tell[];
};
export type Reply = ({ calls: Call[] } | { answer: Final }) & { typed?: Lang };
export type SearchRequest = { query: string; lang: Lang };
export type Source = { title: string; url: string; site: string; date?: string };
export type Found = Source & { text: string };

/* On the phone. */

/** Something that can be shown. It holds its numbers, so an old answer still says what it said. */
export type Card = { id: string; /** How it was chosen to be drawn, and what they changed that to on the card. */ draw?: Spec; way?: Spec } & (
  | { is: 'look'; look: Look; drawn: Drawn; /** What a total or a sum is made of. */ inside?: Drawn }
  /** A budget, the goal, the bank, a bill: anything `core/ask.ts` answers. */
  | { is: 'answer'; a: AskAnswer }
  | { is: 'shops'; job: ShopJob; result: ShopResult }
  | { is: 'web'; found: Source[] }
  /** Something was done, or is ready for one tap. */
  | { is: 'done'; line: string; /** What it means for their month. */ note?: string; undo?: string; /** The payments it added or changed, so a word right after can put them right. */ rows?: string[]; /** They took it back. */ undone?: true; tap?: Tap }
);
/** The last step is always theirs: a message to send, a page to open, or a date for the calendar. */
export type Tap = { do: 'share'; text: string } | { do: 'open'; url: string; label: string } | { do: 'remind'; title: string; on: string; /** "18:00", when they said one. */ time?: string };

/** How he got there, for anyone who taps his sentence to see. `did` is one line for each tool, with what it found, in their language. */
export type How = {
  /** What wrote down a spoken question, and how long that took. */
  heard?: { ms: number };
  did: { tool: ToolName; line: string; /** Something a bank or a card said, that no card shows. */ from?: 'bank' }[];
  /** The model that chose the steps, and how long all of it took. Left out when the phone did it alone. */
  model?: string; ms?: number;
};

export type Turn = {
  id: string;
  /** The app's own time when it was asked, which in the sample month isn't today. */
  at: string;
  /** Empty when he began. */
  heard: string;
  lang: Lang;
  /** The language his words are in when they are written in English letters. `lang` is then the app's. */
  letters?: Lang;
  /** The answer in words, as `words.ts` reads it. Empty when what was done says it all. */
  say: string;
  next?: string[];
  /** Drawn under the words. */
  cards: Card[];
  /** What else the words rest on. It isn't drawn, and opens from the line of sources. */
  basis?: Card[];
  /** The card each amount in the words came from: "₹8,791" to "c1". */
  links?: Record<string, string>;
  /** What the amounts in the words are, so that a later answer knows when one of them no longer holds. */
  said?: Fact[];
  by: 'phone' | 'ai';
  from?: 'agent';
  how?: How;
};
/** Kept on this phone only. `at` is when it began. */
export type Chat = { id: string; at: string; turns: Turn[] };

/** What a tool gives back: `text` for the model, `card` for the person. */
export type Ran = { text: string; card?: Card };
/** While it works, in the person's language: "Looking at Rapido", and under it what he found so far. */
export type Working = { tool: ToolName; line: string; done: string[]; /** Cards the phone is sure of, on the screen while his words are on their way. The whole answer comes with the same id. */ early?: Turn };
export type Ask = (heard: string, on: { working(w: Working): void }, signal: AbortSignal) => Promise<Turn | undefined>;
export type Sealed = Out<Request>;
