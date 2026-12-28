import type { Answered } from '../core/aboutAnswer.ts';
import type { Answer, Sheet } from '../brain/forAI.ts';
import type { Screen } from '../core/screen.ts';
import type { AskRoute } from '../core/ask.ts';
import { placeOf, type Kind } from '../core/merchants.ts';
import type { ShopEvent, ShopFacts, ShopJob, ShopResult } from '../core/shopping.ts';
import type { Category, Intent, Lang, Spend } from '../core/types.ts';

export type CategoryHint = Pick<Category, 'id' | 'name'>;
export type DocumentKind = 'statement' | 'upi_lite' | 'receipt';
export type PickedFile = { uri: string; name: string; mime: string };
export type Said = { kind: 'audio'; file: PickedFile } | { kind: 'text'; text: string };

export type PlaceMatch = { said: string; name: string; kind: Kind };

/** Last check before a name can leave the phone. Never forward a whole message, reference or UPI address. */
export function merchantName(name: string): boolean {
  if (typeof name !== 'string' || !name || name.length > 60 || name !== name.trim() || !/\p{L}/u.test(name)) return false;
  if (!/^[\p{L}\p{M}\p{N} .&'’*()_/-]+$/u.test(name)) return false;
  // Keep a digit joined to a shop name, but leave out standalone numbers and amounts such as "Rs80".
  if (/\p{N}.*\p{N}.*\p{N}|(?:^|[^\p{L}\p{M}])\p{N}+(?![\p{L}\p{M}\p{N}])|(?:rs|inr)\p{N}/iu.test(name)) return false;
  if (/\b(?:rs|inr|debited|credited|spent|utr|rrn|ref|otp|upi|imps|neft)\b|^unknown\s*payee$/iu.test(name)) return false;
  const place = placeOf(name);
  return place?.kind !== 'person' && place?.kind !== 'cash' && place?.name !== 'Unknown payee';
}

/** The mock server and the offline sample month recognise exactly the same made-up shops. */
const examples: PlaceMatch[] = [
  { said: 'Udupi Café', name: 'Udupi Café', kind: 'eating_out' },
  { said: 'Vegetable market', name: 'Vegetable Market', kind: 'grocery' },
  { said: 'Dosa Corner', name: 'Dosa Corner', kind: 'eating_out' },
  { said: 'Sweet shop', name: 'Sweet Shop', kind: 'eating_out' },
  { said: 'Smilecraftblr', name: 'Smilecraft Dental', kind: 'health' },
  { said: 'Trimtalesindirana', name: 'Trim Tales Salon', kind: 'local' },
];
export const samplePlaces = (names: string[]) => examples.filter((p) => names.includes(p.said));

/** What to look up: their words, or a job the app already understood. */
export type ShopAsk = { kind: 'text'; text: string } | { kind: 'job'; job: ShopJob };

export type Listening = {
  ready(): void;
  words(text: string, final: boolean): void;
  closed(complete: boolean): void;
};

export type Asked = { heard: string; screen?: Screen; route: AskRoute; more?: AskRoute[] };

/**
 * The server receives their words or upload, budget hints and the previous question's screen, never the ledger.
 * With permission it receives unplaced merchant names, and for tips a sheet without names, rupees or dates.
 */
export interface Coach {
  readonly mode: 'mock' | 'live';
  /** "Biryani, paanch sau" → item, amount, category. amount is 0 when none was said. */
  understand(said: Said, lang: Lang, categories: CategoryHint[]): Promise<Intent>;
  /** Decides what was asked, up to three things in one go. The app answers from its own ledger. */
  route(said: Said, lang: Lang, categories: CategoryHint[], last?: Screen): Promise<Asked>;
  /** After ready, send 16 kHz mono PCM16. End drains the last words. Cancel discards them. */
  listen?(lang: Lang, events: Listening): { send(pcm: ArrayBuffer): void; end(): void; cancel(): void };
  /** Reads what they said to a setup question. The app checks it and works out the dates. */
  answer(said: Said, lang: Lang, asked: 'goal' | 'money'): Promise<Answered>;
  /** Names only, never an amount, a date or a person. A name it can't tell is left out. */
  places(names: string[]): Promise<PlaceMatch[]>;
  /** Which ways to save to start with, and a tip for each. The sheet is all it is told. */
  advise(sheet: Sheet): Promise<Answer>;
  /** Looks up prices and reports each shop as it answers. It only reads: nothing is ordered or put in a cart. */
  shop(ask: ShopAsk, lang: Lang, facts: ShopFacts, onEvent?: (e: ShopEvent) => void): Promise<ShopResult>;
  /** Speaks the line and resolves when playback ends. */
  /** `here` keeps the words on the phone and uses its own voice, for a balance or a bill. */
  speak(text: string, lang: Lang, here?: boolean): Promise<void>;
  hush(): void;
  /** `partial` means some pages couldn't be read, so the person should know spends may be missing. */
  readDocument(file: PickedFile, kind: DocumentKind, categories: CategoryHint[]): Promise<{ spends: Spend[]; partial: boolean }>;
}
