import type { AskRoute } from '../core/ask.ts';
import type { Category, Intent, Lang, Spend } from '../core/types.ts';

export type CategoryHint = Pick<Category, 'id' | 'name'>;
export type DocumentKind = 'statement' | 'upi_lite' | 'receipt';
export type PickedFile = { uri: string; name: string; mime: string };
export type Said = { kind: 'audio'; file: PickedFile } | { kind: 'text'; text: string };

/**
 * Everything that needs a model. Budgets, balances and goals never go through here: the server
 * learns what the user said or uploaded, and the app does the arithmetic on the phone.
 */
export interface Coach {
  readonly mode: 'mock' | 'live';
  /** "Biryani, paanch sau" → item, amount, category. amount is 0 when none was said. */
  understand(said: Said, lang: Lang, categories: CategoryHint[]): Promise<Intent>;
  /** Decides what a question is about. The app answers it from its own ledger. */
  route(said: Said, lang: Lang, categories: CategoryHint[]): Promise<{ heard: string; route: AskRoute }>;
  /** Speaks the line and resolves when playback ends. */
  speak(text: string, lang: Lang): Promise<void>;
  hush(): void;
  /** `partial` means some pages couldn't be read, so the person should know spends may be missing. */
  readDocument(file: PickedFile, kind: DocumentKind, categories: CategoryHint[]): Promise<{ spends: Spend[]; partial: boolean }>;
}
