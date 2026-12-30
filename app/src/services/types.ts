import type { FormAsk, Formed } from '../ai/agent/form.ts';
import type { DayAsk } from '../brain/found/types.ts';
import type { Found, Prepared, Reply as AgentReply, Request, SearchRequest } from '../ai/agent/types.ts';
import type { RecapAsk } from '../brain/recap/wire.ts';
import type { PrepareAsk } from '../ai/outbound.ts';
import type { Out, StoryAsk } from '../ai/wire.ts';
import type { Answered } from '../core/aboutAnswer.ts';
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

/**
 * Everything the app asks our server. Only `hear` takes a recording. What leaves the phone is made in `ai/outbound.ts`, which
 * hides people in it, and an `Out` is something it already made.
 */
export interface Coach {
  readonly mode: 'mock' | 'live';
  /** True while another model plays Sarvam on a developer's computer. Then it is slow, and nothing may say Sarvam wrote it. */
  standIn?(): boolean;
  /** Writes a recording down. The words come back to the phone before anything else reads them. */
  hear(clip: PickedFile, lang: Lang): Promise<string>;
  /** "Biryani, paanch sau" → item, amount, category. amount is 0 when none was said. */
  understand(words: string, lang: Lang, categories: CategoryHint[]): Promise<Intent>;
  /** What today is made of: the fact that leads Home, his first line, three questions and the banners. Once a day. */
  notice?(request: Out<DayAsk>, signal: AbortSignal): Promise<unknown>;
  recap?(request: Out<RecapAsk>, signal: AbortSignal): Promise<unknown>;
  /** A month's own sentences, said more warmly. The phone checks each one before it uses it. */
  story?(request: Out<StoryAsk>, signal: AbortSignal): Promise<unknown>;
  /** One round of a question: the tools it wants the phone to run next, or the answer. `onLead` fires with the first sentence while streaming. */
  agent(request: Out<Request>, signal: AbortSignal, onLead?: (text: string) => void): Promise<AgentReply>;
  /** The whole question, and what has to be looked up on the phone to answer it. */
  prepare?(ask: PrepareAsk, signal: AbortSignal): Promise<Prepared>;
  /** The question as a form: which figures it takes and what is done with them. The phone works it out. */
  form?(ask: FormAsk, signal: AbortSignal): Promise<Formed>;
  /** Looks something public up. The question is all that goes, never who asks. */
  search(request: Out<SearchRequest>, signal: AbortSignal): Promise<{ found: Found[] }>;
  /** Opens the way to our server ahead of time, so the first words don't wait for it. */
  warm?(): void;
  /** After ready, send 16 kHz mono PCM16. End drains the last words. Cancel discards them. */
  listen?(lang: Lang, events: Listening): { send(pcm: ArrayBuffer): void; end(): void; cancel(): void };
  /** Reads what they said to a setup question. The app checks it and works out the dates. */
  answer(words: string, lang: Lang, asked: 'goal' | 'money'): Promise<Answered>;
  /** Names only, never an amount, a date or a person. A name it can't tell is left out. */
  places(names: Out<string>[]): Promise<PlaceMatch[]>;
  /** Looks up prices and reports each shop as it answers. It only reads: nothing is ordered or put in a cart. */
  shop(ask: ShopAsk, lang: Lang, facts: ShopFacts, onEvent?: (e: ShopEvent) => void): Promise<ShopResult>;
  /**
   * Speaks the line and resolves when playback ends. `here` keeps the words on the phone and uses its own voice. So does
   * a line that names a person.
   */
  /** Starts fetching speech for a sentence ahead of `speak`, when `here` is false. */
  prefetch?(text: string, lang: Lang, here?: boolean): void;
  speak(text: string, lang: Lang, here?: boolean): Promise<void>;
  hush(): void;
  /** `partial` means some pages couldn't be read, so the person should know spends may be missing. */
  readDocument(file: PickedFile, kind: DocumentKind, categories: CategoryHint[]): Promise<{ spends: Spend[]; partial: boolean }>;
}
