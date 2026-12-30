/** Sarvam's HTTP API, one method per product. Written from https://docs.sarvam.ai/llms.txt on 26 December 2026. */

import { z } from 'zod';
import { isLater } from '../../app/src/core/langs.ts';
import { localAddress } from './settings.ts';
import { ApiError } from './errors.ts';
import { type Charge, dailyLimit, overLimit } from './limit.ts';
import { MAX_PAGES } from './pdf.ts';
import type { Clip, Lang } from './provider.ts';

const BASE = 'https://api.sarvam.ai';

/**
 * In paise, before GST, from https://docs.sarvam.ai/api/getting-started/pricing.md on 29 December 2026.
 * Sarvam calls the price of 105B introductory "through the end of 2026", so read it again after that.
 */
export const PRICE = {
  chat: { in: 1000, cached: 25, out: 2500 }, // a million tokens
  prism: 400, // a million tokens
  hearing: 49, // a minute
  speech: 200, // a thousand characters
  language: 35, // a thousand characters
  page: { basic: 100, advanced: 250 },
};

/** Sarvam takes clips of up to 30 seconds. The size of a file doesn't say how long it lasts, so each counts as the longest. */
export const HEAR_COST = Math.ceil(PRICE.hearing / 2);

const encoder = new TextEncoder();
const bytes = (value: unknown) => encoder.encode(JSON.stringify(value)).length;

/** The most a chat call can cost. Our own prompt and tools are English, at more than three letters a token. Text has never more tokens than bytes. */
function chatCost(request: Chat, serialized?: string) {
  const theirs = bytes(request.messages.slice(1));
  const total = serialized ? encoder.encode(serialized).length : bytes(request);
  const ours = (total - theirs) / 3;
  return Math.ceil(((theirs + ours) * PRICE.chat.in + request.max_tokens * PRICE.chat.out) / 1e6);
}

const transcribed = z.object({ transcript: z.string() });
const chatted = z.object({
  usage: z.object({
    prompt_tokens_details: z.object({ cached_tokens: z.int().nonnegative().nullish() }).nullish(),
    completion_tokens_details: z.object({ reasoning_tokens: z.int().nonnegative().nullish() }).nullish(),
  }).nullish().catch(undefined),
  choices: z.array(z.object({
    message: z.object({
      content: z.string().nullish(),
      tool_calls: z.array(z.object({ function: z.object({ name: z.string(), arguments: z.string().catch('') }) })
        .catch({ function: { name: '', arguments: '' } })).nullish(),
    }),
  })).min(1),
});
const decided = z.object({ answers: z.record(z.string(), z.object({ choice: z.string(), probabilities: z.record(z.string(), z.number()) })) });
const identified = z.object({ language_code: z.string().nullish(), script_code: z.string().nullish() });
const submitted = z.object({ job_id: z.string() });
const jobStatus = z.object({ status: z.string(), error: z.object({ retryable: z.boolean().optional() }).nullish() });
const jobResult = z.object({ status: z.string(), result: z.unknown(), annotations: z.unknown() });

/** `cost` is the most one attempt can cost, in paise. Only what Sarvam gives for free may say 0. */
type Call = { cost: number; method?: 'GET' | 'POST'; body?: BodyInit; headers?: Record<string, string>; timeoutMs: number; deadline?: number; retry?: boolean | '429' };

export type Message =
  | { role: 'system' | 'user' | 'assistant'; content: string }
  | { role: 'assistant'; content: null; tool_calls: { id: string; type: 'function'; function: { name: string; arguments: string } }[] }
  | { role: 'tool'; tool_call_id: string; content: string };

type Chat = {
  model: 'sarvam-105b' | 'sarvam-105b-conversations';
  messages: Message[];
  max_tokens: number;
  [key: string]: unknown;
};

/** Without `charge`, this copy of the server counts by itself and stops at ₹50 a day. */
export type SarvamOptions = { charge?: Charge; base?: string; fetch?: typeof fetch; wait?: (ms: number) => Promise<void> };

const json = (body: unknown) => ({ body: JSON.stringify(body), headers: { 'content-type': 'application/json' } });

function form(fields: Record<string, string>, clip: Clip, filename: string): FormData {
  const f = new FormData();
  f.set('file', new Blob([clip.data], { type: clip.mime }), filename);
  for (const [key, value] of Object.entries(fields)) f.set(key, value);
  return f;
}

export class Sarvam {
  readonly #key: string;
  readonly #base: string;
  readonly #fetch: typeof fetch;
  readonly #charge: Charge;
  readonly wait: (ms: number) => Promise<void>;
  /** How long one answer may take. A stand-in on the developer's own computer is slow, and its slowness says nothing about the app. */
  readonly answerMs: number;

  constructor(key: string, options: SarvamOptions = {}) {
    this.#base = localAddress(options.base) ?? BASE;
    this.#key = this.#base === BASE ? key : '';
    this.answerMs = this.#base === BASE ? 16_000 : 60_000;
    // Workers reject the global fetch when it is called as a method of another object.
    this.#fetch = options.fetch ?? ((input, init) => fetch(input, init));
    this.#charge = options.charge ?? dailyLimit(5000);
    this.wait = options.wait ?? ((ms) => new Promise((done) => setTimeout(done, ms)));
  }

  transcribe(clip: Clip, lang: Lang, deadline?: number, terms?: string[]) {
    const body = form({ model: 'saaras:v4', mode: 'codemix', language_code: lang, ...(terms && { keyterms: JSON.stringify(terms) }) }, clip, 'clip');
    return this.#json('/speech-to-text', { cost: HEAR_COST, body, timeoutMs: 12_000, deadline }, transcribed);
  }

  async chat(request: Chat, deadline?: number, options: Partial<Pick<Call, 'retry' | 'timeoutMs'>> = {}) {
    const body = JSON.stringify(request);
    const { choices, usage } = await this.#json('/v2/chat/completions', {
      cost: chatCost(request, body), body, headers: { 'content-type': 'application/json' }, timeoutMs: 8_000, deadline, ...options,
    }, chatted);
    logUsage(usage);
    return choices[0].message;
  }

  /** Streams SSE deltas from chat completions and falls back to plain JSON if an upstream answers non-streamed. */
  async chatStream(
    request: Chat,
    onDelta: (name: string, argsChunk: string) => void,
    deadline?: number,
    options: Partial<Pick<Call, 'retry' | 'timeoutMs'>> = {},
  ) {
    const streamed = { ...request, stream: true };
    const body = JSON.stringify(streamed);
    return this.#call('/v2/chat/completions', {
      cost: chatCost(streamed, body), body, headers: { 'content-type': 'application/json' }, timeoutMs: 8_000, deadline, ...options,
    }, async (r) => {
      const type = r.headers.get('content-type') ?? '';
      if (!type.includes('text/event-stream') || !r.body) {
        const parsed = chatted.safeParse(await r.json().catch(() => undefined));
        if (!parsed.success) throw badReply();
        logUsage(parsed.data.usage);
        return parsed.data.choices[0].message;
      }
      const reader = r.body.getReader();
      const streamDecoder = new TextDecoder();
      let rest = '';
      let content = '';
      const calls: { function: { name: string; arguments: string } }[] = [];
      let usage: z.infer<typeof chatted>['usage'];
      for (;;) {
        const { done, value } = await reader.read();
        const lines = (rest + (value ? streamDecoder.decode(value, { stream: true }) : streamDecoder.decode())).split(/\r?\n/);
        rest = done ? '' : lines.pop()!;
        for (const raw of lines) {
          if (!raw.startsWith('data:')) continue;
          const payload = raw.slice(5).trim();
          if (!payload || payload === '[DONE]') continue;
          let chunk: { usage?: z.infer<typeof chatted>['usage']; choices?: { delta?: { content?: string; tool_calls?: { index?: number; function?: { name?: string; arguments?: string } }[] } }[] };
          try { chunk = JSON.parse(payload); } catch { continue; }
          if (chunk.usage) usage = chunk.usage;
          const delta = chunk.choices?.[0]?.delta;
          if (!delta) continue;
          if (typeof delta.content === 'string') content += delta.content;
          for (const tc of delta.tool_calls ?? []) {
            const idx = tc.index ?? 0;
            const slot = (calls[idx] ??= { function: { name: '', arguments: '' } });
            if (tc.function?.name) slot.function.name += tc.function.name;
            if (tc.function?.arguments) {
              slot.function.arguments += tc.function.arguments;
              if (slot.function.name) onDelta(slot.function.name, tc.function.arguments);
            }
          }
        }
        if (done) break;
      }
      logUsage(usage);
      const tool_calls = calls.filter(Boolean);
      if (!tool_calls.length && !content) throw badReply();
      return { content: content || null, tool_calls: tool_calls.length ? tool_calls : null };
    });
  }

  async decide(state: unknown, questions: Record<string, object>, timeoutMs = 4_000, deadline?: number) {
    const request = { model: 'sarvam-prism', state, questions };
    const cost = Math.ceil((bytes(request) * PRICE.prism) / 1e6);
    const { answers } = await this.#json('/v2/systemone', { cost, ...json(request), timeoutMs, deadline }, decided);
    return answers;
  }

  /** Which language a text is in, and in whose letters. Somebody waits for an answer behind it, so it has half a second and one try. */
  identify(text: string, withinMs = 500) {
    const input = text.slice(0, 1000);
    const cost = Math.ceil((input.length * PRICE.language) / 1000);
    return this.#json('/text-lid', { cost, ...json({ input }), timeoutMs: withinMs, deadline: Date.now() + withinMs, retry: false }, identified);
  }

  /** The time limit covers the wait for the first byte. After that the audio flows straight through. */
  async speak(text: string, lang: Lang, speaker: string): Promise<ReadableStream<Uint8Array>> {
    const request = {
      text, speaker, language_code: lang, model: 'bulbul:v4-flash', output_audio_codec: 'mp3', output_audio_bitrate: '64k',
      // The phone writes numbers out in words for the first three. In the others they come as digits, and this reads them.
      enable_preprocessing: isLater(lang),
    };
    const cost = Math.ceil((text.length * PRICE.speech) / 1000);
    return this.#call('/text-to-speech/stream', { cost, ...json(request), timeoutMs: 8_000 }, async (r) => {
      if (!r.body) throw badReply();
      return r.body;
    });
  }

  /** Starts an Extract job and returns its id. */
  async extract(file: Clip, options: { schema: object; instructions: string; mode: 'basic' | 'advanced'; language?: string }) {
    const { schema, ...rest } = options;
    const name = `document.${file.mime === 'application/pdf' ? 'pdf' : file.mime === 'image/png' ? 'png' : 'jpg'}`;
    const body = form({ ...rest, schema: JSON.stringify(schema) }, file, name);
    // The same key on our one retry stops Sarvam starting, and billing, a second job.
    const headers = { 'Idempotency-Key': crypto.randomUUID() };
    const pages = file.pages ?? (file.mime === 'application/pdf' ? MAX_PAGES : 1);
    return (await this.#json('/doc-ai/v1/job/extract', { cost: pages * PRICE.page[options.mode], body, headers, timeoutMs: 30_000 }, submitted)).job_id;
  }

  /** Not retried here: the caller polls, so the next poll is the retry. */
  jobStatus(id: string) {
    return this.#json(`/doc-ai/v1/job/${encodeURIComponent(id)}/status`, { cost: 0, method: 'GET', timeoutMs: 5_000, retry: false }, jobStatus);
  }

  jobResult(id: string) {
    return this.#json(`/doc-ai/v1/job/${encodeURIComponent(id)}/results`, { cost: 0, method: 'GET', timeoutMs: 10_000 }, jobResult);
  }

  #json<T>(path: string, call: Call, shape: z.ZodType<T>): Promise<T> {
    return this.#call(path, call, async (r) => {
      const parsed = shape.safeParse(await r.json().catch(() => undefined));
      if (!parsed.success) throw badReply();
      return parsed.data;
    });
  }

  async #call<T>(path: string, call: Call, read: (r: Response) => Promise<T>): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      // Waited for, or calls made at the same moment could pass the limit together. A retry may be billed too, unless its key says it is the same job.
      let charged: Promise<boolean> | undefined;
      if (call.cost && !(attempt && call.headers?.['Idempotency-Key'])) {
        const race = this.#charge.parallel?.(call.cost) ?? false;
        const result = this.#charge(call.cost);
        if (result === false) throw overLimit();
        if (result !== true) {
          if (race) charged = result;
          else if (!(await result)) throw overLimit();
        }
      }
      const remaining = (call.deadline ?? Infinity) - Date.now();
      if (remaining <= 0) throw timedOut();
      const abort = new AbortController();
      let denied = false;
      charged?.then((ok) => { if (!ok) { denied = true; abort.abort(); } }, () => { denied = true; abort.abort(); });
      const timer = setTimeout(() => abort.abort(), Math.min(call.timeoutMs, remaining));
      let failure: Failure;
      try {
        const response = await this.#fetch(this.#base + path, {
          method: call.method ?? 'POST',
          headers: { ...call.headers, ...(this.#key && { 'api-subscription-key': this.#key }) },
          body: call.body,
          signal: abort.signal,
          // Some Sarvam routes redirect to plain http, which would send the key unencrypted.
          redirect: 'manual',
        });
        if (charged && !(await charged)) {
          await response.body?.cancel();
          throw overLimit();
        }
        if (response.ok) return await read(response);
        failure = await describe(response);
      } catch (error) {
        if (denied) throw overLimit();
        if (error instanceof ApiError) throw error;
        throw abort.signal.aborted
          ? timedOut()
          : new ApiError(502, 'We couldn’t reach the voice service. Try again.', { retryable: true });
      } finally {
        clearTimeout(timer);
      }
      // Untrusted upstream codes on chat calls can echo a merchant name.
      const code = path === '/v2/chat/completions' ? '' : ` ${failure.code}`;
      console.warn(`sarvam ${path.replace(/job\/(?!extract)[^/]+/, 'job/:id')} ${failure.status}${code}`);
      const delay = retryDelay(failure);
      const mayRetry = call.retry === '429' ? failure.status === 429 : call.retry !== false;
      if (attempt > 0 || !mayRetry || delay === undefined) throw toApiError(failure);
      if (call.deadline && Date.now() + delay >= call.deadline) throw toApiError(failure);
      await this.wait(delay);
    }
  }
}

const logUsage = (usage: z.infer<typeof chatted>['usage']) => {
  const cached = usage?.prompt_tokens_details?.cached_tokens;
  if (cached != null) console.info('sarvam cached input tokens', cached);
  const thinking = usage?.completion_tokens_details?.reasoning_tokens;
  if (thinking) console.warn('sarvam thinking tokens', thinking);
};

const timedOut = () => new ApiError(504, 'That took too long. Try again.', { retryable: true });
const badReply = () => new ApiError(502, 'The voice service sent a reply we couldn’t read. Try again.', { retryable: true });

type Failure = { status: number; code: string; retryAfter?: number };

/** Keeps only the machine-readable code: error messages can quote what the user sent. */
async function describe(response: Response): Promise<Failure> {
  const body = (await response.json().catch(() => undefined)) as { code?: unknown; error?: { code?: unknown } } | undefined;
  const code = body?.error?.code ?? body?.code;
  const after = response.headers.get('retry-after');
  return {
    status: response.status,
    code: typeof code === 'string' && /^[\w-]{1,60}$/.test(code) ? code : 'unknown',
    retryAfter: after && /^\d+$/.test(after) ? Number(after) : undefined,
  };
}

/** Codes the docs say will not clear by waiting. */
const PERMANENT = new Set(['seat_budget_exhausted_error', 'service_unavailable']);

function retryDelay({ status, code, retryAfter }: Failure): number | undefined {
  if ((status !== 429 && status < 500) || PERMANENT.has(code)) return undefined;
  // Someone is holding a phone: past this, telling them to retry beats waiting.
  if (retryAfter !== undefined && retryAfter > 3) return undefined;
  return retryAfter === undefined ? 400 : retryAfter * 1000;
}

function toApiError({ status, code, retryAfter }: Failure): ApiError {
  if (status === 401 || status === 402 || status === 403 || code === 'seat_budget_exhausted_error') {
    return new ApiError(503, 'The voice service isn’t available right now.', { retryable: false });
  }
  if (status === 429) return new ApiError(503, 'The voice service is busy. Try again in a moment.', { retryable: true, retryAfter: retryAfter ?? 5 });
  if (status >= 500) return new ApiError(502, 'The voice service had a problem. Try again.', { retryable: true });
  if (status === 400 || status === 413 || status === 422) {
    return new ApiError(422, 'We couldn’t read that. Check the recording or file and try again.', { retryable: false });
  }
  return new ApiError(502, 'The voice service had a problem.', { retryable: false });
}
