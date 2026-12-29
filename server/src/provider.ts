import type { Claim } from '../../app/src/brain/found/types.ts';
import type { DayRequest } from './day.ts';
import type { NoticeRequest } from './notice.ts';
import type { StoryRequest } from './story.ts';
import type { UnderstoodShop } from './shopping/index.ts';
import type { ModelAnswer } from '../../app/src/core/aboutAnswer.ts';
import type { Request as AgentRequest, Reply as AgentReply } from '../../app/src/ai/agent/types.ts';
import type { Intent, Lang, Spend } from '../../app/src/core/types.ts';
import type { CategoryHint, DocumentKind, PlaceMatch } from '../../app/src/services/types.ts';

export type { CategoryHint, DocumentKind, Intent, Lang, ModelAnswer, Spend };

/** `pages` is what a document is charged by. */
export type Clip = { data: Uint8Array<ArrayBuffer>; mime: string; pages?: number };

/** confident is false when the app should ask the user to check the category. */
export type Understood = Intent & { confident: boolean };
/** What a setup answer is about. The app reads shoe sizes and head counts itself. */
export type Topic = 'goal' | 'money';
/** answer is null when no model read the words. The app then reads `heard` itself. */
export type Answered = { heard: string; answer: ModelAnswer | null };
/** The app gives each spend its id. */
export type NewSpend = Omit<Spend, 'id'>;
/** partial is true when some pages could not be read, so spends may be missing. */
export type ReadSpends = { spends: NewSpend[]; partial?: true };

export interface Provider {
  /** What today is made of, chosen from what the phone proved. */
  day?(request: DayRequest): Promise<object>;
  /** Patterns for an older version of the app. */
  notice?(request: NoticeRequest): Promise<Claim[]>;
  /** A month's plain sentences in Chanakya's voice, one for each. */
  story?(request: StoryRequest): Promise<string[]>;
  understand(text: string, lang: Lang, categories: CategoryHint[]): Promise<Understood>;
  places(names: string[]): Promise<PlaceMatch[]>;
  shop(text: string, lang: Lang): Promise<UnderstoodShop>;
  hear(clip: Clip, lang: Lang, terms?: string[]): Promise<{ heard: string }>;
  agent(request: AgentRequest, onLead?: (text: string) => void): Promise<AgentReply>;
  answer(text: string, lang: Lang, asked: Topic): Promise<Answered>;
  /** MP3, or null when the app should use the phone's own voice. */
  speak(text: string, lang: Lang): Promise<ReadableStream<Uint8Array> | null>;
  readDocument(file: Clip, kind: DocumentKind, categories: CategoryHint[]): Promise<ReadSpends>;
}
