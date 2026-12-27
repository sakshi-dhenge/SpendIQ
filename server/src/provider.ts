import type { UnderstoodShop } from './shopping/index.ts';
import type { AskRoute } from '../../app/src/core/ask.ts';
import type { Intent, Lang, Spend } from '../../app/src/core/types.ts';
import type { CategoryHint, DocumentKind } from '../../app/src/services/types.ts';

export type { AskRoute, CategoryHint, DocumentKind, Intent, Lang, Spend };

export type Clip = { data: Uint8Array<ArrayBuffer>; mime: string };
export type Said = string | Clip;

/** confident is false when the app should ask the user to check the category. */
export type Understood = Intent & { confident: boolean };
export type Asked = { heard: string; route: AskRoute };
/** The app gives each spend its id. */
export type NewSpend = Omit<Spend, 'id'>;
/** partial is true when some pages could not be read, so spends may be missing. */
export type ReadSpends = { spends: NewSpend[]; partial?: true };

/** Everything that needs a model. It learns what the user said or uploaded, never balances or budgets. */
export interface Provider {
  understand(said: Said, lang: Lang, categories: CategoryHint[]): Promise<Understood>;
  shop(said: Said, lang: Lang): Promise<UnderstoodShop>;
  route(said: Said, lang: Lang, categories: CategoryHint[]): Promise<Asked>;
  /** MP3, or null when the app should use the phone's own voice. */
  speak(text: string, lang: Lang): Promise<ReadableStream<Uint8Array> | null>;
  readDocument(file: Clip, kind: DocumentKind, categories: CategoryHint[]): Promise<ReadSpends>;
}
