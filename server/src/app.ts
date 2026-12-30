import { createHash, timingSafeEqual } from 'node:crypto';
import { type Context, Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { z } from 'zod';
import { merchantName } from '../../app/src/services/types.ts';
import { isLater } from '../../app/src/core/langs.ts';
import { ApiError } from './errors.ts';
import { lang, wrongLang } from './languages.ts';
import { type Allow, type Charge, dailyLimit, overLimit } from './limit.ts';
import { LiveProvider } from './live.ts';
import { mockProvider } from './mock.ts';
import { isDay, readDay } from './day.ts';
import { readNotice } from './notice.ts';
import { readPlain } from './plain.ts';
import { readPrepare } from './prepare.ts';
import { readFormAsk } from './form.ts';
import { checkDocument } from './pdf.ts';
import { NAME } from './prompts.ts';
import type { Clip, Lang, Provider } from './provider.ts';
import { searcher } from './search.ts';
import { readRecap } from './recap.ts';
import { countryOf, seenRow } from './seen.ts';
import { readStory } from './story.ts';
import { readAgent, readSearch } from './wire.ts';
import { HEAR_COST, Sarvam } from './sarvam.ts';
import { shop, sources } from './shopping/index.ts';
import { facts, readyJob } from './shopping/parse.ts';
import { modeName, type Settings } from './settings.ts';

const MAX_FILE = 10_000_000;
const MAX_TEXT = 500;
/** How many of an address's calls in a minute one document uses. */
const DOCUMENT_CALLS = 5;

const topic = z.enum(['goal', 'money']);
const kind = z.enum(['statement', 'upi_lite', 'receipt']);
const categories = z.array(z.object({ id: z.string().min(1).max(100), name: z.string().trim().min(1).max(80) })).min(1).max(30);
const payees = z.strictObject({ names: z.array(z.string()).min(1).max(40).pipe(z.array(z.string().refine(merchantName))) });
/** The phone says English, Hindi and Marathi numbers in words. In the other languages Sarvam reads the digits, but never enough of them in a row to be an account. */
const speech = z.strictObject({ text: z.string().trim().min(1).max(600).regex(/^[^@{}₹]+$/), lang })
  .refine(({ text, lang }) => !(isLater(lang) ? /\p{Nd}{6}/u : /\p{N}/u).test(text));

// Browsers and phones label some voice recordings as video.
const AUDIO = /^(audio\/[\w.+-]+|video\/(mp4|webm|3gpp))$/;

const invalid = (message: string, status = 422) => new ApiError(status, message, { retryable: false });

function check<T>(shape: z.ZodType<T>, value: unknown, message: string): T {
  const parsed = shape.safeParse(value);
  if (!parsed.success) throw invalid(message);
  return parsed.data;
}

const readForm = (c: Context) =>
  c.req.formData().catch((error: unknown) => {
    if (error instanceof ApiError) throw error;
    throw invalid('Send this as multipart/form-data.', 400);
  });

const readLang = (form: FormData) => check(lang, form.get('lang'), wrongLang);

function readCategories(form: FormData) {
  let value: unknown;
  try {
    value = JSON.parse(String(form.get('categories')));
  } catch {
    // Falls through to the same message as a wrong shape.
  }
  return check(categories, value, 'categories must be a JSON list of 1 to 30 {id, name}.');
}

async function readFile(entry: File, what: string): Promise<Uint8Array<ArrayBuffer>> {
  if (entry.size === 0) throw invalid(`The ${what} is empty.`);
  if (entry.size > MAX_FILE) throw tooLarge();
  return new Uint8Array(await entry.arrayBuffer());
}

// Our own name isn't among them: with it, "Swiggy" was written down as "SpendIQ" in seven of eight languages.
const commonTerms = [NAME, 'Swiggy', 'Zomato', 'Blinkit', 'Amazon', 'Flipkart', 'UPI', 'EMI', 'SIP', 'autopay'];
const terms = z.array(z.string().trim().min(1).max(64).regex(/^[^@\p{N}\p{C}]+$/u)).max(40);

function keyterms(values: unknown[]): string[] {
  const message = 'Send up to 40 shop or budget names, without digits or @.';
  if (!values.length) return commonTerms;
  if (values.length !== 1 || typeof values[0] !== 'string') throw invalid(message);
  let raw: unknown;
  try { raw = JSON.parse(values[0]); } catch { throw invalid(message); }
  const names = check(terms, raw, message);
  return [...new Set([...commonTerms, ...names])].slice(0, 50);
}

async function readClip(form: FormData): Promise<Clip> {
  const audio = form.get('audio');
  if (!(audio instanceof File) || form.getAll('audio').length !== 1 || form.getAll('lang').length !== 1
    || [...form.keys()].some(k => k !== 'lang' && k !== 'audio' && k !== 'terms')) throw invalid('Send one recording and lang.');
  const mime = audio.type.split(';')[0].trim().toLowerCase();
  if (!AUDIO.test(mime)) throw invalid('Send an audio recording, such as M4A, WebM or WAV.', 415);
  return { data: await readFile(audio, 'recording'), mime: mime.replace('video/', 'audio/') };
}

function readText(form: FormData): string {
  const text = form.get('text');
  if (form.has('audio') || [...form.values()].some(v => v instanceof File) || form.getAll('text').length !== 1
    || typeof text !== 'string' || !text.trim()) throw invalid('Send text only.');
  if (text.trim().length > MAX_TEXT) throw invalid(`Keep it under ${MAX_TEXT} characters.`);
  return text.trim();
}

const tooLarge = () => invalid('That file is too large. The limit is 10 MB.', 413);

export type AppOptions = {
  settings: Settings;
  allow: Allow;
  clientIp: (c: Context) => string;
  provider?: Provider;
  listen?: (c: Context, language: Lang | 'auto', terms?: string[], paid?: Promise<boolean>) => Promise<Response>;
  /** All live calls take from this one amount: `Sarvam` for each of its own, and a shop or web search a paisa. */
  charge?: Charge;
  /** Adds one to a row of `seen.ts`, or without a row reads them all. */
  seen?: (row?: string) => Promise<unknown>;
  /** Web searches left today, when more than one copy of the server has to share them. */
  searches?: Charge;
};

/** Goes on after the answer has left. Outside Cloudflare there is nothing to tell. */
function behind(c: Context, work: Promise<unknown>) {
  const quiet = work.catch(() => {});
  try { c.executionCtx.waitUntil(quiet); } catch { /* no such thing here */ }
}

const digest = (s: string) => createHash('sha256').update(s).digest();

function readJson(raw: unknown): unknown {
  if (typeof raw !== 'string' || raw.length > 2048) throw invalid('Send facts and job as small JSON objects.');
  try { return JSON.parse(raw); } catch { throw invalid('Send facts and job as JSON.'); }
}

export const makeProvider = (s: Settings, charge: Charge): Provider => (s.mode === 'live' ? new LiveProvider(new Sarvam(s.apiKey, { base: s.sarvamUrl, charge }), undefined, s.agentModel) : mockProvider);

export function createApp({ settings, allow, clientIp, listen, charge = dailyLimit(settings.dailyLimit), provider = makeProvider(settings, charge), searches, seen }: AppOptions) {
  const app = new Hono();
  const registry = sources(settings, charge);
  const search = searcher(settings, charge, undefined, searches);
  const token = settings.mode === 'live' && settings.appToken && digest(`Bearer ${settings.appToken}`);

  app.onError((error, c) => {
    if (error instanceof ApiError) {
      if (error.retryAfter) c.header('Retry-After', String(error.retryAfter));
      return c.json({ error: error.message, retryable: error.retryable }, error.status as ContentfulStatusCode);
    }
    // The message is left out: JSON errors quote the text they failed on, which is the user's.
    console.error('unexpected', error.name, error.stack?.split('\n').filter((l) => /^\s+at /.test(l)).slice(0, 5).join('\n'));
    return c.json({ error: 'Something went wrong. Try again.', retryable: true }, 500);
  });
  app.notFound((c) => c.json({ error: 'Not found', retryable: false }, 404));

  app.use(cors({ origin: settings.corsOrigins, allowMethods: ['GET', 'POST'], allowHeaders: ['content-type', 'authorization'], maxAge: 86_400 }));
  app.use('/v1/*', async (c, next) => {
    if (c.req.path === '/v1/agent' || c.req.path === '/v1/search') c.header('Cache-Control', 'no-store');
    // CORS stops another website from reading an answer, not from sending the form that costs money. Phones send no Origin,
    // and the web app under the server's own address sends that address.
    const origin = c.req.header('origin');
    if (c.req.method === 'POST' && origin !== undefined && origin !== new URL(c.req.url).origin && !settings.corsOrigins.includes(origin)) {
      throw invalid('This website can’t use the server.', 403);
    }
    if (token && !timingSafeEqual(token, digest(c.req.header('authorization') ?? ''))) {
      throw invalid('A valid app token is required.', 401);
    }
    const cost = c.req.path === '/v1/documents' ? DOCUMENT_CALLS : 1;
    if (!(await allow(clientIp(c), cost))) {
      throw new ApiError(429, 'That’s a lot of requests. Wait a minute and try again.', { retryable: true, retryAfter: 60 });
    }
    await next();
  });
  app.use('/v1/*', bodyLimit({ maxSize: MAX_FILE + 100_000, onError: () => { throw tooLarge(); } }));

  app.get('/health', (c) => c.json({ ok: true, mode: modeName(settings) }));

  // How many came, and nothing about who. Cloudflare names the country; the address itself goes no further than the limit above.
  app.post('/v1/seen', async (c) => {
    const row = seenRow(await c.req.json().catch(() => undefined), countryOf(c));
    if (!row) throw invalid('Send what was opened.');
    await seen?.(row);
    return c.body(null, 204);
  });
  const reader = settings.seenKey && digest(`Bearer ${settings.seenKey}`);
  app.get('/v1/seen', async (c) => {
    if (!reader || !seen || !timingSafeEqual(reader, digest(c.req.header('authorization') ?? ''))) return c.notFound();
    c.header('Cache-Control', 'no-store');
    return c.json(await seen());
  });

  app.post('/v1/purchase', async (c) => {
    const form = await readForm(c);
    const [language, cats] = [readLang(form), readCategories(form)];
    const said = readText(form);
    return c.json(await provider.understand(said, language, cats));
  });

  app.post('/v1/hear', async (c) => {
    const form = await readForm(c);
    const language = readLang(form);
    const terms = keyterms(form.getAll('terms'));
    const clip = await readClip(form);
    c.header('Cache-Control', 'no-store');
    return c.json(await provider.hear(clip, language, settings.sarvamUrl ? undefined : terms));
  });

  app.post('/v1/agent', async (c) => {
    const request = readAgent(await c.req.json().catch(() => undefined));
    // One question can come back a few times with what the phone looked up. Nobody waits for the count.
    if (seen && !request.steps.length) behind(c, seen(`asked ${countryOf(c)}`));
    if (c.req.header('Accept') !== 'application/x-ndjson') return c.json(await provider.agent(request));
    const encoder = new TextEncoder();
    c.header('Content-Type', 'application/x-ndjson');
    return c.body(new ReadableStream({
      async start(controller) {
        const send = (event: object) => controller.enqueue(encoder.encode(JSON.stringify(event) + '\n'));
        try {
          const reply = await provider.agent(request, (text) => send({ event: 'lead', text }));
          send({ event: 'reply', reply });
        } catch (error) {
          if (error instanceof ApiError) send({ event: 'error', status: error.status, error: error.message, retryable: error.retryable });
          else send({ event: 'error', status: 500, error: 'Something went wrong. Try again.', retryable: true });
        }
        controller.close();
      },
    }));
  });

  // A question in another language, in plain English, so that the phone can work out its part of the answer.
  app.post('/v1/plain', async (c) => {
    const request = readPlain(await c.req.json().catch(() => undefined));
    c.header('Cache-Control', 'no-store');
    return c.json(await provider.plain?.(request) ?? {});
  });

  // What they mean and what has to be looked up for it. The phone looks it up, and only that is answered from.
  app.post('/v1/prepare', async (c) => {
    const request = readPrepare(await c.req.json().catch(() => undefined));
    c.header('Cache-Control', 'no-store');
    return c.json(await provider.prepare?.(request) ?? { looks: [] });
  });

  // The question as a form: which figures it takes, and what is done with them. The phone looks them up and does the sum.
  app.post('/v1/form', async (c) => {
    const request = readFormAsk(await c.req.json().catch(() => undefined));
    c.header('Cache-Control', 'no-store');
    return c.json(await provider.form?.(request) ?? {});
  });

  app.post('/v1/notice', async (c) => {
    c.header('Cache-Control', 'no-store');
    const body: unknown = await c.req.json().catch(() => undefined);
    if (isDay(body)) return c.json(await provider.day?.(readDay(body)) ?? {});
    // A version of the app from before 29 December 2026 asks for patterns only.
    const request = readNotice(body);
    return c.json({ claims: await provider.notice?.(request) ?? [] });
  });

  app.post('/v1/recap', async (c) => {
    c.header('Cache-Control', 'no-store');
    const request = readRecap(await c.req.json().catch(() => undefined));
    return c.json({ pages: await provider.recap?.(request) ?? [] });
  });

  app.post('/v1/story', async (c) => {
    c.header('Cache-Control', 'no-store');
    const request = readStory(await c.req.json().catch(() => undefined));
    return c.json({ lines: await provider.story?.(request) ?? [] });
  });

  app.post('/v1/search', async (c) => {
    const request = readSearch(await c.req.json().catch(() => undefined));
    return c.json({ found: await search(request) });
  });

  // WebSocket handshakes use GET. A plain POST cannot switch protocols.
  app.on(['GET', 'POST'], '/v1/listen', async (c) => {
    if (c.req.method !== 'GET' || c.req.header('upgrade')?.toLowerCase() !== 'websocket') {
      c.header('Upgrade', 'websocket');
      throw invalid('Open a WebSocket to listen.', 426);
    }
    if (!listen || settings.mode !== 'live') throw invalid('Use recorded audio instead.', 503);
    const language = check(z.union([lang, z.literal('auto')]), c.req.query('lang') ?? 'auto', 'Unsupported language.');
    // This one goes to Sarvam past our client, so it is counted here.
    const race = charge.parallel?.(HEAR_COST) ?? false;
    const paid = charge(HEAR_COST);
    if (paid === false) throw overLimit();
    let pending: Promise<boolean> | undefined;
    if (paid !== true) {
      if (race) pending = paid;
      else if (!(await paid)) throw overLimit();
    }
    // Only our own fixed words: names of shops don't belong in an address.
    return listen(c, language, settings.sarvamUrl ? undefined : commonTerms, pending);
  });

  app.post('/v1/answer', async (c) => {
    const form = await readForm(c);
    const language = readLang(form);
    const asked = check(topic, form.get('asked'), 'asked must be goal or money.');
    const said = readText(form);
    return c.json(await provider.answer(said, language, asked));
  });

  app.post('/v1/places', async (c) => {
    const body = check(payees, await c.req.json().catch(() => undefined), 'Send 1 to 40 merchant names of up to 60 characters each.');
    c.header('Cache-Control', 'no-store');
    return c.json({ places: await provider.places([...new Set(body.names)]) });
  });

  app.post('/v1/shop', async (c) => {
    const form = await readForm(c);
    if ([...form.keys()].some((k) => !['lang', 'text', 'job', 'facts'].includes(k) || form.getAll(k).length !== 1)) {
      throw invalid('Send only lang, text or job, and optional facts.');
    }
    if (form.has('text') === form.has('job')) throw invalid('Send text or one job.');
    const language = readLang(form);
    const context = { location: settings.shopLocation, ...check(facts, readJson(form.get('facts') ?? '{}'), 'Check the packs, location and size.') };
    // A price being watched is already understood, so it costs no model call.
    const ready = form.has('job') ? check(readyJob, readJson(form.get('job')), 'Check the shopping job.') : undefined;
    const said = ready ? '' : readText(form);
    const request = ready ? { heard: '', job: ready } : await provider.shop(said, language);
    c.header('Cache-Control', 'no-store');
    if (c.req.header('Accept') !== 'application/x-ndjson') return c.json(await shop(request, context, registry));
    const encoder = new TextEncoder();
    c.header('Content-Type', 'application/x-ndjson');
    return c.body(new ReadableStream({
      async start(controller) {
        await shop(request, context, registry, (event) => controller.enqueue(encoder.encode(JSON.stringify(event) + '\n')));
        controller.close();
      },
    }));
  });

  app.post('/v1/speak', async (c) => {
    const body = check(speech, await c.req.json().catch(() => undefined), 'Send lang and up to 600 characters of spoken words, with digits only where the phone has no words for them.');
    const audio = await provider.speak(body.text, body.lang);
    return audio ? c.body(audio, 200, { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' }) : c.body(null, 204);
  });

  app.post('/v1/documents', async (c) => {
    const form = await readForm(c);
    const documentKind = check(kind, form.get('kind'), 'kind must be statement, upi_lite or receipt.');
    const cats = readCategories(form);
    const file = form.get('file');
    if (!(file instanceof File)) throw invalid('Send a file.');
    const document = await checkDocument(await readFile(file, 'file'));
    return c.json(await provider.readDocument(document, documentKind, cats));
  });

  return app;
}
