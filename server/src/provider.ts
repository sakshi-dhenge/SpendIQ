import type { UnderstoodShop } from './shopping/index.ts';
import type { ModelAnswer } from '../../app/src/core/aboutAnswer.ts';
import type { Screen } from '../../app/src/core/screen.ts';
import type { AskRoute } from '../../app/src/core/ask.ts';
import type { Answer, Sheet } from '../../app/src/brain/forAI.ts';
import type { Intent, Lang, Spend } from '../../app/src/core/types.ts';
import type { CategoryHint, DocumentKind, PlaceMatch } from '../../app/src/services/types.ts';

export type { AskRoute, CategoryHint, DocumentKind, Intent, Lang, ModelAnswer, Spend };

export type Clip = { data: Uint8Array<ArrayBuffer>; mime: string };
export type Said = string | Clip;

/** confident is false when the app should ask the user to check the category. */
export type Understood = Intent & { confident: boolean };
/** `more` is what else they asked in the same breath, at most two things. */
export type Asked = { heard: string; screen: Screen; route: AskRoute; more: AskRoute[] };
/** What a setup answer is about. The app reads shoe sizes and head counts itself. */
export type Topic = 'goal' | 'money';
/** answer is null when no model read the words. The app then reads `heard` itself. */
export type Answered = { heard: string; answer: ModelAnswer | null };
/** The app gives each spend its id. */
export type NewSpend = Omit<Spend, 'id'>;
/** partial is true when some pages could not be read, so spends may be missing. */
export type ReadSpends = { spends: NewSpend[]; partial?: true };

/**
 * Model inputs include speech, uploads, unplaced merchant names and the sheet, which has no names or rupees in it.
 * Balances and budgets stay on the phone.
 */
export interface Provider {
  understand(said: Said, lang: Lang, categories: CategoryHint[]): Promise<Understood>;
  places(names: string[]): Promise<PlaceMatch[]>;
  /** Which ways to save to start with, and a tip for each with tags where the names and amounts go. */
  advise(sheet: Sheet): Promise<Answer>;
  shop(said: Said, lang: Lang): Promise<UnderstoodShop>;
  route(said: Said, lang: Lang, categories: CategoryHint[], last?: Screen): Promise<Asked>;
  answer(said: Said, lang: Lang, asked: Topic): Promise<Answered>;
  /** MP3, or null when the app should use the phone's own voice. */
  speak(text: string, lang: Lang): Promise<ReadableStream<Uint8Array> | null>;
  readDocument(file: Clip, kind: DocumentKind, categories: CategoryHint[]): Promise<ReadSpends>;
}
