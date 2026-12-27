import { z } from 'zod';
import { dayIn } from '../../app/src/core/afford.ts';
import { ANSWER_SCHEMA, BILL_KINDS } from '../../app/src/core/aboutAnswer.ts';
import { offlineJob } from '../../app/src/core/shopJob.ts';
import { guessCategory, parsePurchase, saidPrices, tokens } from '../../app/src/services/parse.ts';
import { routeOffline } from '../../app/src/services/route.ts';
import { rowsFromExtract, toSpend, wholeRupees } from './documents.ts';
import { ApiError, nothingHeard } from './errors.ts';
import { parsed } from './mock.ts';
import * as prompts from './prompts.ts';
import type { Answered, Asked, AskRoute, CategoryHint, Clip, DocumentKind, Lang, ModelAnswer, Provider, ReadSpends, Said, Topic, Understood } from './provider.ts';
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
const byName = (categories: CategoryHint[], name: unknown) =>
  typeof name === 'string' ? categories.find((c) => c.name.toLowerCase() === name.trim().toLowerCase())?.id : undefined;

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

  constructor(sarvam: Sarvam) {
    this.#sarvam = sarvam;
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
    const read = await orElse(async () => {
      const list = names(categories);
      const { content } = await this.#sarvam.chat({
        model: 'sarvam-105b',
        messages: [{ role: 'system', content: prompts.purchase(list) }, { role: 'user', content: JSON.stringify(text) }],
        response_format: { type: 'json_schema', json_schema: { name: 'purchase', strict: true, schema: prompts.purchaseSchema(list) } },
        // null turns reasoning off, which is on by default and slow.
        reasoning_effort: null,
        temperature: 0,
        max_tokens: 1024,
      });
      return readFound(content);
    }, () => undefined);
    return read ? this.#settle(read, text, [text], categories) : parsed(text, categories);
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

  async route(said: Said, lang: Lang, categories: CategoryHint[]): Promise<Asked> {
    const heard = (typeof said === 'string' ? said : (await this.#sarvam.transcribe(said, lang)).transcript).trim();
    if (!heard) throw nothingHeard();
    const route = await orElse(async () => {
      const { tool_calls } = await this.#sarvam.chat({
        model: 'sarvam-105b-conversations',
        messages: [{ role: 'system', content: prompts.ROUTE }, { role: 'user', content: JSON.stringify(heard) }],
        tools: prompts.routeTools(names(categories)),
        tool_choice: 'required',
        parallel_tool_calls: false,
        temperature: 0,
        max_tokens: 200,
      });
      return readRoute(tool_calls?.[0]?.function, categories, heard);
    }, () => undefined);
    return { heard, route: route ?? routeOffline(heard, categories) };
  }

  async answer(said: Said, lang: Lang, asked: Topic): Promise<Answered> {
    const heard = (typeof said === 'string' ? said : (await this.#sarvam.transcribe(said, lang)).transcript).trim();
    if (!heard) throw nothingHeard();
    const answer = await orElse(async () => {
      const { content } = await this.#sarvam.chat({
        model: 'sarvam-105b',
        messages: [{ role: 'system', content: prompts.answer(asked) }, { role: 'user', content: JSON.stringify(heard) }],
        response_format: { type: 'json_schema', json_schema: { name: 'setup_answer', strict: true, schema: ANSWER_SCHEMA } },
        reasoning_effort: null,
        temperature: 0,
        max_tokens: 1024,
      });
      return readAnswered(content);
    }, () => null);
    return { heard, answer };
  }

  async shop(said: Said, lang: Lang) {
    const heard = (typeof said === 'string' ? said : (await this.#sarvam.transcribe(said, lang)).transcript).trim();
    if (!heard) throw nothingHeard();
    if (heard.length > 500) throw new ApiError(422, 'Try a shorter shopping request.', { retryable: false });
    const job = await orElse(async () => {
      const { tool_calls } = await this.#sarvam.chat({
        model: 'sarvam-105b', messages: [{ role: 'system', content: instructions }, { role: 'user', content: JSON.stringify(heard) }],
        tools, tool_choice: 'required', parallel_tool_calls: false, reasoning_effort: null, temperature: 0, max_tokens: 512,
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

function readRoute(call: { name: string; arguments: string } | undefined, categories: CategoryHint[], heard: string): AskRoute | undefined {
  if (call?.name === 'show_goal') return { kind: 'goal' };
  if (call?.name === 'show_top_category') return { kind: 'top_category' };
  if (call?.name === 'show_today') return { kind: 'today' };
  if (call?.name === 'show_next_payment') return { kind: 'next_debit' };
  if (call?.name === 'ask_the_shops') return { kind: 'shop' };
  if (call?.name === 'cannot_answer') return { kind: 'unknown' };
  if (call?.name !== 'show_category_left' && call?.name !== 'can_they_afford') return undefined;
  try {
    const said = JSON.parse(call.arguments) as { category?: unknown; amount?: unknown };
    const categoryId = byName(categories, said.category);
    if (call.name === 'can_they_afford') {
      // A price counts only if it was really said, and "on the 28th" is not a price.
      const amount = wholeRupees(said.amount);
      if (amount && saidPrices(dayIn(heard, new Date()).rest).includes(amount)) return { kind: 'afford', amount, ...(categoryId && { categoryId }) };
    }
    return categoryId ? { kind: 'category_left', categoryId } : undefined;
  } catch {
    return undefined;
  }
}
