import type { Answered } from '../core/aboutAnswer.ts';
import type { AskRoute } from '../core/ask.ts';
import type { ShopEvent, ShopFacts, ShopJob, ShopResult } from '../core/shopping.ts';
import type { Category, Intent, Lang, Spend } from '../core/types.ts';

export type CategoryHint = Pick<Category, 'id' | 'name'>;
export type DocumentKind = 'statement' | 'upi_lite' | 'receipt';
export type PickedFile = { uri: string; name: string; mime: string };
export type Said = { kind: 'audio'; file: PickedFile } | { kind: 'text'; text: string };

/** What to look up: their words, or a job the app already understood. */
export type ShopAsk = { kind: 'text'; text: string } | { kind: 'job'; job: ShopJob };

export type Asked = { heard: string; route: AskRoute; more?: AskRoute[] };

/**
 * Everything that needs a model. Budgets, balances and goals never go through here: the server
 * learns what the user said or uploaded, and the app does the arithmetic on the phone.
 */
export interface Coach {
  readonly mode: 'mock' | 'live';
  /** "Biryani, paanch sau" → item, amount, category. amount is 0 when none was said. */
  understand(said: Said, lang: Lang, categories: CategoryHint[]): Promise<Intent>;
  /** Decides what was asked, up to three things in one go. The app answers from its own ledger. */
  route(said: Said, lang: Lang, categories: CategoryHint[]): Promise<Asked>;
  /** Reads what they said to a setup question. The app checks it and works out the dates. */
  answer(said: Said, lang: Lang, asked: 'goal' | 'money'): Promise<Answered>;
  /** Looks up prices and reports each shop as it answers. It only reads: nothing is ordered or put in a cart. */
  shop(ask: ShopAsk, lang: Lang, facts: ShopFacts, onEvent?: (e: ShopEvent) => void): Promise<ShopResult>;
  /** Speaks the line and resolves when playback ends. */
  speak(text: string, lang: Lang): Promise<void>;
  hush(): void;
  /** `partial` means some pages couldn't be read, so the person should know spends may be missing. */
  readDocument(file: PickedFile, kind: DocumentKind, categories: CategoryHint[]): Promise<{ spends: Spend[]; partial: boolean }>;
}
