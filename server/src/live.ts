import { z } from 'zod';
import { ANSWER_SCHEMA, BILL_KINDS } from '../../app/src/core/aboutAnswer.ts';
import { offlineJob } from '../../app/src/core/shopJob.ts';
import { guessCategory, parsePurchase, saidPrices, tokens } from '../../app/src/services/parse.ts';
import type { Screen } from '../../app/src/core/screen.ts';
import type { Sheet } from '../../app/src/brain/forAI.ts';
import { readAdvice } from './advise.ts';
import { rowsFromExtract, toSpend, wholeRupees } from './documents.ts';
import { ApiError, nothingHeard } from './errors.ts';
import { parsed } from './mock.ts';
import { readPlaces } from './places.ts';
import * as prompts from './prompts.ts';
import type { Answered, Asked, CategoryHint, Clip, DocumentKind, Lang, ModelAnswer, Provider, ReadSpends, Said, Topic, Understood } from './provider.ts';
import { contextForModel, modelAsk, offlineAsk } from './screens.ts';
import { byName } from './routes.ts';
import { instructions, readJob, tools } from './shopping/parse.ts';
import type { Sarvam } from './sarvam.ts';

/** Prism's probabilities are calibrated, so at 0.8 about one accepted answer in five or fewer is wrong. */
const SURE = 0.8;

/** The top-ranked care voice in Sarvam's guide for English and Hindi is the same person. Marathi has no ranking. */
const VOICES: Record<Lang, string> = {
  'en-IN': 'aparna_en_companion',
  'hi-IN': 'aparna_hi_customer',
  'mr-IN': 'ishita_mr_conversational',
};

// 25 polls keeps a document under the 50 outgoing calls that a free Cloudflare Worker may make per request.
const POLL_MS = 3_000;
const MAX_POLLS = 25;
const POLL_LIMIT_MS = 80_000;
const QUESTIONS_PER_CALL = 100;

/** Someone is holding a phone: this long to hear them, retry included, and this long in all. The app waits a little longer. */
const HEAR_MS = 10_000;
const ANSWER_MS = 16_000;

/** Leaving it out means "low". Sarvam's chat page says null turns it off for 105B, its model table says "none": `npm run smoke` checks. */
export const NO_THINKING = null;
export type Asking = { model: 'sarvam-105b' | 'sarvam-105b-conversations'; reasoning_effort?: typeof NO_THINKING | 'low' };
export const ASKING: Asking = { model: 'sarvam-105b', reasoning_effort: NO_THINKING };

const found = z.object({ item: z.string().nullish(), amount: z.unknown(), amount_words: z.string().nullish(), category: z.string().nullish() });
type Found = z.infer<typeof found>;

function readFound(text: string | null | undefined): Found | undefined {
  try {
    // Dictate has no JSON mode, so allow for a code fence around the object.
    return found.safeParse(JSON.parse(text!.slice(text!.indexOf('{'), text!.lastIndexOf('}') + 1))).data;
  } catch {
    return undefined;
  }
}

const answered: z.ZodType<ModelAnswer> = z.object({
  goal: z.object({ name: z.string(), amount: z.int(), day: z.int(), month: z.int(), year: z.int(), months_from_now: z.int(), why: z.string() }),
  payday: z.int(),
  last_working_day: z.boolean(),
  pay: z.int(),
  bills: z.array(z.object({ kind: z.enum(BILL_KINDS), amount: z.int(), day: z.int() })).max(20),
});

function readAnswered(text: string | null | undefined): ModelAnswer | null {
  try {
    return answered.safeParse(JSON.parse(text!)).data ?? null;
  } catch {
    return null;
  }
}

const names = (categories: CategoryHint[]) => [...new Set(categories.map((c) => c.name))];

/** The model decides which number is the price. It counts only if that number was really said. */
export function saidAmount({ amount, amount_words }: Found, heard: string[]): number {
  const price = wholeRupees(amount);
  const sources = heard.filter((s) => s.trim());
  if (!price || !sources.length || sources.some((s) => !saidPrices(s).includes(price))) return 0;
  const quote = amount_words?.trim();
  if (!quote) return price;
  if (!saidPrices(quote).includes(price)) return 0;
  const words = (s: string) => ` ${tokens(s.toLowerCase()).join(' ')} `;
  return sources.some((s) => words(s).includes(words(quote))) ? price : 0;
}

/** Runs a model call and uses the fallback if it fails. Bugs in our own code still surface. */
async function orElse<T>(call: () => Promise<T>, fallback: () => T): Promise<T> {
  try {
    return await call();
  } catch (error) {
    if (error instanceof ApiError) return fallback();
    throw error;
  }
}

export class LiveProvider implements Provider {
  readonly #sarvam: Sarvam;
  readonly #asking: Asking;

  constructor(sarvam: Sarvam, asking = ASKING) {
    this.#sarvam = sarvam;
    this.#asking = asking;
  }

  async understand(said: Said, lang: Lang, categories: CategoryHint[]): Promise<Understood> {
    if (typeof said === 'string') return this.#understandText(said, categories);
    // Reserve three seconds for transcription even if Dictate times out.
    const deadline = Date.now() + 6_500;
    let result;
    try {
      result = await this.#sarvam.dictate(said, lang, prompts.dictatePurchase(names(categories)), deadline - 3_000);
    } catch (error) {
      if (!(error instanceof ApiError && error.retryable)) throw error;
      if (error.retryAfter && Date.now() + error.retryAfter * 1000 >= deadline) throw error;
      const heard = (await this.#sarvam.transcribe(said, lang, deadline)).transcript.trim();
      if (!heard) throw nothingHeard();
      return parsed(heard, categories);
    }
    const { text, transcript, output } = result;
    const heard = text?.trim() || transcript?.trim();
    if (!heard) throw nothingHeard();
    const read = output?.degraded ? undefined : readFound(output?.text);
    return read ? this.#settle(read, heard, [heard, transcript ?? ''], categories, deadline) : parsed(transcript?.trim() || heard, categories);
  }

  async #understandText(text: string, categories: CategoryHint[]): Promise<Understood> {
    const deadline = Date.now() + ANSWER_MS;
    const read = await orElse(async () => {
      const list = names(categories);
      const { content } = await this.#sarvam.chat({
        model: 'sarvam-105b',
        messages: [{ role: 'system', content: prompts.purchase(list) }, { role: 'user', content: JSON.stringify(text) }],
        response_format: { type: 'json_schema', json_schema: { name: 'purchase', strict: true, schema: prompts.purchaseSchema(list) } },
        // Thinking is on by default and takes seconds before the first word. /v2 turns it off with this word, not with null.
        reasoning_effort: NO_THINKING,
        temperature: 0,
        max_tokens: 1024,
      }, deadline);
      return readFound(content);
    }, () => undefined);
    return read ? this.#settle(read, text, [text], categories, deadline) : parsed(text, categories);
  }

  /** Checks everything the model said before the app sees it. */
  async #settle(read: Found, heard: string, sources: string[], categories: CategoryHint[], deadline?: number): Promise<Understood> {
    const item = read.item?.trim().slice(0, 80) || parsePurchase(heard, categories).item;
    const intent = { item: item[0].toUpperCase() + item.slice(1), amount: saidAmount(read, sources), heard };
    const named = byName(categories, read.category);
    const guess = guessCategory(heard, categories);
    if (named && (!guess || guess === named)) return { ...intent, categoryId: named, confident: true };

    // Unclear: the model was unsure, or the offline reading disagrees with it.
    const picks = await this.#pick({ purchase: heard }, { purchase: 'this purchase' }, categories, undefined, deadline);
    const pick = picks.purchase;
    return { ...intent, categoryId: pick?.id ?? named ?? guess ?? categories[0].id, confident: pick?.sure ?? false };
  }

  /** Asks sarvam-prism for a category per key. A key is missing when nothing fits or the call failed. */
  async #pick(state: Record<string, string>, subjects: Record<string, string>, categories: CategoryHint[], timeoutMs?: number, deadline?: number) {
    const questions = Object.fromEntries(
      Object.entries(subjects).map(([key, subject]) => [key, prompts.categoryQuestion(categories.map((c) => c.name), subject)]),
    );
    const answers = await orElse(() => this.#sarvam.decide(state, questions, timeoutMs, deadline), () => ({}) as Awaited<ReturnType<Sarvam['decide']>>);
    const picks: Record<string, { id: string; sure: boolean } | undefined> = {};
    for (const [key, { choice, probabilities }] of Object.entries(answers)) {
      const id = /^c\d+$/.test(choice) ? categories[Number(choice.slice(1))]?.id : undefined;
      if (id) picks[key] = { id, sure: (probabilities[choice] ?? 0) >= SURE };
    }
    return picks;
  }

  async route(said: Said, lang: Lang, categories: CategoryHint[], last?: Screen): Promise<Asked> {
    const start = Date.now();
    const heard = (typeof said === 'string' ? said : (await this.#sarvam.transcribe(said, lang, start + HEAR_MS)).transcript).trim();
    if (!heard) throw nothingHeard();
    const ask = await orElse(async () => {
      const { tool_calls } = await this.#sarvam.chat({
        ...this.#asking,
        messages: [{ role: 'system', content: prompts.ROUTE }, { role: 'user', content: JSON.stringify({ heard, last: contextForModel(last, categories) }) }],
        tools: prompts.routeTools(names(categories)),
        tool_choice: 'required',
        parallel_tool_calls: true,
        temperature: 0,
        max_tokens: 1024,
      }, start + ANSWER_MS, { retry: false, timeoutMs: ANSWER_MS });
      return modelAsk(tool_calls ?? [], heard, categories, last);
    }, () => undefined);
    return ask ?? offlineAsk(heard, categories, last);
  }

  async answer(said: Said, lang: Lang, asked: Topic): Promise<Answered> {
    const start = Date.now();
    const heard = (typeof said === 'string' ? said : (await this.#sarvam.transcribe(said, lang, start + HEAR_MS)).transcript).trim();
    if (!heard) throw nothingHeard();
    const answer = await orElse(async () => {
      const { content } = await this.#sarvam.chat({
        model: 'sarvam-105b',
        messages: [{ role: 'system', content: prompts.answer(asked) }, { role: 'user', content: JSON.stringify(heard) }],
        response_format: { type: 'json_schema', json_schema: { name: 'setup_answer', strict: true, schema: ANSWER_SCHEMA } },
        reasoning_effort: NO_THINKING,
        temperature: 0,
        max_tokens: 1024,
      }, start + ANSWER_MS);
      return readAnswered(content);
    }, () => null);
    return { heard, answer };
  }

  async places(names: string[]) {
    const { content } = await this.#sarvam.chat({
      model: 'sarvam-105b',
      messages: [{ role: 'system', content: prompts.PLACES }, { role: 'user', content: JSON.stringify(names) }],
      response_format: { type: 'json_schema', json_schema: { name: 'places', strict: true, schema: prompts.PLACES_SCHEMA } },
      reasoning_effort: NO_THINKING, temperature: 0, max_tokens: 4096,
    }, Date.now() + ANSWER_MS, { retry: false, timeoutMs: ANSWER_MS });
    return readPlaces(names, content);
  }

  /** The sheet is the whole user message. Nothing else about the person goes with it. */
  async advise(sheet: Sheet) {
    const { content } = await this.#sarvam.chat({
      model: 'sarvam-105b',
      messages: [{ role: 'system', content: prompts.advise }, { role: 'user', content: JSON.stringify(sheet) }],
      response_format: { type: 'json_schema', json_schema: { name: 'advice', strict: true, schema: prompts.adviseSchema(sheet.ways.map((w) => w.tag)) } },
      reasoning_effort: NO_THINKING, temperature: 0, max_tokens: 1024,
    }, Date.now() + ANSWER_MS, { retry: false, timeoutMs: ANSWER_MS });
    return readAdvice(sheet, content);
  }

  async shop(said: Said, lang: Lang) {
    const heard = (typeof said === 'string' ? said : (await this.#sarvam.transcribe(said, lang)).transcript).trim();
    if (!heard) throw nothingHeard();
    if (heard.length > 500) throw new ApiError(422, 'Try a shorter shopping request.', { retryable: false });
    const job = await orElse(async () => {
      const { tool_calls } = await this.#sarvam.chat({
        model: 'sarvam-105b', messages: [{ role: 'system', content: instructions }, { role: 'user', content: JSON.stringify(heard) }],
        tools, tool_choice: 'required', parallel_tool_calls: false, reasoning_effort: NO_THINKING, temperature: 0, max_tokens: 512,
      });
      return readJob(heard, tool_calls?.[0]?.function);
    }, () => undefined);
    return { heard, job: job ?? offlineJob(heard) };
  }

  speak(text: string, lang: Lang) {
    return this.#sarvam.speak(text, lang, VOICES[lang]);
  }

  async readDocument(file: Clip, kind: DocumentKind, categories: CategoryHint[]): Promise<ReadSpends> {
    const id = await this.#sarvam.extract(file, {
      schema: prompts.EXTRACT_SCHEMAS[kind],
      instructions: prompts.EXTRACT_INSTRUCTIONS,
      // Sarvam's bank statement guide asks for advanced: transaction tables run across pages.
      ...(kind === 'statement' ? { mode: 'advanced', language: 'en-IN' } : { mode: 'basic' }),
    });
    await this.#finish(id);
    const { status, result, annotations } = await this.#sarvam.jobResult(id);
    const rows = rowsFromExtract(kind, result, annotations, new Date());
    const picks = await this.#categorise(rows.map((r) => r.hint), categories);
    return {
      spends: rows.map((row) => {
        const pick = picks.get(row.hint);
        return toSpend(row, kind, pick?.id ?? guessCategory(row.hint, categories) ?? categories[0].id, pick?.sure ?? false);
      }),
      ...(status === 'partially_completed' && { partial: true as const }),
    };
  }

  async #finish(id: string): Promise<void> {
    const started = Date.now();
    for (let poll = 0; poll < MAX_POLLS && Date.now() - started < POLL_LIMIT_MS; poll++) {
      await this.#sarvam.wait(POLL_MS);
      const job = await this.#sarvam.jobStatus(id).catch((error: unknown) => {
        if (error instanceof ApiError && error.retryable) return undefined;
        throw error;
      });
      if (job?.status === 'completed' || job?.status === 'partially_completed') return;
      if (job && ['failed', 'rejected', 'cancelled'].includes(job.status)) {
        throw new ApiError(422, 'We couldn’t read this document. Try a clearer copy.', { retryable: job.error?.retryable === true });
      }
    }
    throw new ApiError(504, 'Reading this is taking too long. Try again, or send fewer pages.', { retryable: true });
  }

  /** One question per different payee, all in one request unless there are more than 100. */
  async #categorise(hints: string[], categories: CategoryHint[]) {
    const distinct = [...new Set(hints)].filter(Boolean);
    const batches = Array.from({ length: Math.ceil(distinct.length / QUESTIONS_PER_CALL) }, (_, i) =>
      distinct.slice(i * QUESTIONS_PER_CALL, (i + 1) * QUESTIONS_PER_CALL));
    const picks = await Promise.all(batches.map((batch) => {
      const state = Object.fromEntries(batch.map((hint, i) => [`p${i}`, hint]));
      const subjects = Object.fromEntries(batch.map((_, i) => [`p${i}`, `payment p${i}`]));
      return this.#pick(state, subjects, categories, 15_000);
    }));
    return new Map(batches.flatMap((batch, b) => batch.map((hint, i) => [hint, picks[b][`p${i}`]] as const)));
  }
}
