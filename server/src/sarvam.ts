/** Sarvam's HTTP API, one method per product. Written from https://docs.sarvam.ai/llms.txt on 26 December 2026. */

import { z } from 'zod';
import { localAddress } from './settings.ts';
import { ApiError } from './errors.ts';
import type { Clip, Lang } from './provider.ts';

const BASE = 'https://api.sarvam.ai';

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
const submitted = z.object({ job_id: z.string() });
const jobStatus = z.object({ status: z.string(), error: z.object({ retryable: z.boolean().optional() }).nullish() });
const jobResult = z.object({ status: z.string(), result: z.unknown(), annotations: z.unknown() });

type Call = { method?: 'GET' | 'POST'; body?: BodyInit; headers?: Record<string, string>; timeoutMs: number; deadline?: number; retry?: boolean };

export type Message =
  | { role: 'system' | 'user'; content: string }
  | { role: 'assistant'; content: null; tool_calls: { id: string; type: 'function'; function: { name: string; arguments: string } }[] }
  | { role: 'tool'; tool_call_id: string; content: string };

type Chat = {
  model: 'sarvam-105b' | 'sarvam-105b-conversations';
  messages: Message[];
  [key: string]: unknown;
};

export type SarvamOptions = { base?: string; fetch?: typeof fetch; wait?: (ms: number) => Promise<void> };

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
  readonly wait: (ms: number) => Promise<void>;

  constructor(key: string, options: SarvamOptions = {}) {
    this.#base = localAddress(options.base) ?? BASE;
    this.#key = this.#base === BASE ? key : '';
    // Workers reject the global fetch when it is called as a method of another object.
    this.#fetch = options.fetch ?? ((input, init) => fetch(input, init));
    this.wait = options.wait ?? ((ms) => new Promise((done) => setTimeout(done, ms)));
  }

  transcribe(clip: Clip, lang: Lang, deadline?: number, terms?: string[]) {
    const body = form({ model: 'saaras:v4', mode: 'codemix', language_code: lang, ...(terms && { keyterms: JSON.stringify(terms) }) }, clip, 'clip');
    return this.#json('/speech-to-text', { body, timeoutMs: 12_000, deadline }, transcribed);
  }

  async chat(request: Chat, deadline?: number, options: Partial<Pick<Call, 'retry' | 'timeoutMs'>> = {}) {
    const { choices, usage } = await this.#json('/v2/chat/completions', { ...json(request), timeoutMs: 8_000, deadline, ...options }, chatted);
    const cached = usage?.prompt_tokens_details?.cached_tokens;
    if (cached != null) console.info('sarvam cached input tokens', cached);
    const thinking = usage?.completion_tokens_details?.reasoning_tokens;
    if (thinking) console.warn('sarvam thinking tokens', thinking);
    return choices[0].message;
  }

  async decide(state: unknown, questions: Record<string, object>, timeoutMs = 4_000, deadline?: number) {
    const { answers } = await this.#json('/v2/systemone', { ...json({ model: 'sarvam-prism', state, questions }), timeoutMs, deadline }, decided);
    return answers;
  }

  /** The time limit covers the wait for the first byte. After that the audio flows straight through. */
  async speak(text: string, lang: Lang, speaker: string): Promise<ReadableStream<Uint8Array>> {
    const request = {
      text, speaker, language_code: lang, model: 'bulbul:v4-flash', output_audio_codec: 'mp3', output_audio_bitrate: '64k',
      enable_preprocessing: false,
    };
    return this.#call('/text-to-speech/stream', { ...json(request), timeoutMs: 8_000 }, async (r) => {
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
    return (await this.#json('/doc-ai/v1/job/extract', { body, headers, timeoutMs: 30_000 }, submitted)).job_id;
  }

  /** Not retried here: the caller polls, so the next poll is the retry. */
  jobStatus(id: string) {
    return this.#json(`/doc-ai/v1/job/${encodeURIComponent(id)}/status`, { method: 'GET', timeoutMs: 5_000, retry: false }, jobStatus);
  }

  jobResult(id: string) {
    return this.#json(`/doc-ai/v1/job/${encodeURIComponent(id)}/results`, { method: 'GET', timeoutMs: 10_000 }, jobResult);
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
      const remaining = (call.deadline ?? Infinity) - Date.now();
      if (remaining <= 0) throw timedOut();
      const abort = new AbortController();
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
        if (response.ok) return await read(response);
        failure = await describe(response);
      } catch (error) {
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
      if (attempt > 0 || call.retry === false || delay === undefined) throw toApiError(failure);
      if (call.deadline && Date.now() + delay >= call.deadline) throw toApiError(failure);
      await this.wait(delay);
    }
  }
}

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
