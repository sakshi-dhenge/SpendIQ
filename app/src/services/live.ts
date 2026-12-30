import type { Formed } from '../ai/agent/form.ts';
import { fetch as streamed } from 'expo/fetch';
import type { Found, Prepared, Reply as AgentReply } from '../ai/agent/types.ts';
import { newNames, unmask } from '../ai/names.ts';
import { answerOut, clipOut, fileOut, jsonOut, mask, placesOut, prepareOut, askFormOut, purchaseOut, shopOut, termsOut, voiceOut } from '../ai/outbound.ts';
import type { Out } from '../ai/wire.ts';
import type { Answered } from '../core/aboutAnswer.ts';
import type { Ledger } from '../core/ask.ts';
import type { ShopEvent, ShopResult } from '../core/shopping.ts';
import type { Intent, Lang, Spend } from '../core/types.ts';
import * as audio from '../voice/audio';
import type { Playing } from '../voice/player.ts';
import { phoneVoice } from './phoneVoice.ts';
import type { Coach, PlaceMatch } from './types.ts';

/** Longer than the server's own limits, 10 seconds for a recording and 16 for a question, with time to send it. */
const HEAR_MS = 18_000;
/** The phone can read these words by itself, so nobody waits longer for a better reading. */
const WORDS_MS = 8000;
/** `ai/agent/run.ts` gives up long before this on a live server. A stand-in takes this long. */
const AGENT_MS = 75_000;
/** Understanding the words, then the slowest shop with its one retry. */
const SHOP_MS = 20_000;
/** Reading a long statement really takes this long. */
const READ_MS = 95_000;
/** Past this the phone's own voice, which is plainer, says it. The words are on the screen by then, so the good voice may take a while on a slow connection. */
const VOICE_MS = 7000;
/** The rest of the line is needed only once the first sentence has been heard. */
const REST_MS = 6000;
const HEALTH_MS = 5000;
/** After this long without a reply the connection is gone, whoever stopped waiting for it. */
const LATE_MS = 6000;
/** For this long after a lost connection the phone says a line itself, or the answer would wait for one more failure. */
const LOST_MS = 10_000;
/** A reply this recent means the way is still open. */
const OPEN_MS = 60_000;

/** Why our server gave nothing: no way to it, something on its side, or today's money is used up. */
export type Trouble = 'lost' | 'busy' | 'limit';
/** How a call fails. There is no `why` when the server read what was sent and refused it. */
export type Failed = { code?: number; why?: Trouble };

/** How Android and iPhone say that nothing was sent at all. Only then can asking once more not cost twice. */
const NEVER_LEFT = /resolve host|failed to connect|could not connect|connection refused|appears to be offline|hostname could not be found|network is unreachable/i;
const AGAIN_MS = 800;

/** One call to our server. The time limit covers reading the whole reply, not only its first byte. */
async function reach<T>(url: string, init: RequestInit, ms: number, read: (r: Response) => Promise<T>, signal?: AbortSignal, fetcher: typeof fetch = fetch): Promise<T> {
  const abort = new AbortController();
  const stop = () => abort.abort();
  if (signal?.aborted) stop();
  signal?.addEventListener('abort', stop);
  const timer = setTimeout(stop, ms);
  const send = () => fetcher(url, { ...init, signal: abort.signal });
  let answered = false;
  try {
    const r = await send().catch(async (e: unknown) => {
      if (abort.signal.aborted || !NEVER_LEFT.test(String(e))) throw e;
      await new Promise((go) => setTimeout(go, AGAIN_MS));
      return send();
    });
    if (r.ok) return await read(r);
    answered = true;
    const said = (await r.json().catch(() => null)) as { error?: string; retryable?: boolean } | null;
    // A refusal that isn't in our server's words is a Wi-Fi login page or a filter in between.
    const why: Trouble | undefined = r.status === 429 && said?.retryable === false ? 'limit' : r.status === 429 || r.status >= 500 ? 'busy' : said?.error ? undefined : 'lost';
    throw Object.assign(new Error(said?.error ?? `${r.status}`), { code: r.status, why });
  } catch (e) {
    if (answered || signal?.aborted) throw e;
    throw Object.assign(new Error('No reply', { cause: e }), { why: 'lost' as const });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
}

/** The way to our server. `ask` learns what mode it is in, and `warm` opens the connection before anybody waits for it. */
export function wayTo(url: string) {
  let asking: Promise<{ mode: string }> | undefined;
  let open = 0;
  const ask = () => (asking ??= reach(`${url}/health`, {}, HEALTH_MS, async (r) => {
    const { mode } = (await r.json()) as { mode?: unknown };
    if (typeof mode !== 'string') throw new Error('This is not our server');
    open = Date.now();
    return { mode };
  }).finally(() => { asking = undefined; }));
  return { ask, warm: () => { if (Date.now() - open > OPEN_MS) void ask().catch(() => {}); } };
}

/** The first sentence and what follows it, so the first can be heard while the rest is still being made. */
function inTwo(text: string): string[] {
  const m = /^([^]*?(?<!\bRs)[.!?।])\s+(\S[^]*)$/.exec(text.trim());
  return m ? [m[1], m[2]] : [text];
}

/** One opening of the app, for our count. It also gets through while the page is being left. */
export const tellSeen = async (url: string, row: Out<string>): Promise<boolean> =>
  (await fetch(url + '/v1/seen', { method: 'POST', body: row, headers: { 'Content-Type': 'application/json' }, keepalive: true })).ok;

/**
 * Our server, which holds the Sarvam key. `post` takes only what `ai/outbound.ts` made. `ledger` is there to know who to hide
 * in their words. Of it only the names of shops and budgets go with a recording, and only once they `agreed`.
 */
export function liveCoach(url: string, token?: string, ledger: () => Pick<Ledger, 'spends' | 'categories'> = () => ({ spends: [], categories: [] }), agreed = () => true): Coach {
  const spends = () => ledger().spends;
  const terms = () => termsOut(agreed() ? ledger() : { spends: [], categories: [] });
  /** When the connection was last lost, until something arrives again. */
  let lost = 0;
  async function post<T>(path: string, body: Out<FormData> | Out<string>, ms: number, read: (r: Response) => Promise<T>, signal?: AbortSignal, extra?: Record<string, string>, fetcher: typeof fetch = fetch): Promise<T> {
    const began = Date.now();
    const headers = { ...(token ? { Authorization: `Bearer ${token}` } : null), ...(typeof body === 'string' ? { 'Content-Type': 'application/json' } : null), ...extra };
    try {
      const got = await reach(url + path, { method: 'POST', body, headers }, ms, read, signal, fetcher);
      lost = 0;
      return got;
    } catch (e) {
      if ((e as Failed).why === 'lost' || (signal?.aborted && Date.now() - began > LATE_MS)) lost = Date.now();
      throw e;
    }
  }
  /** Their words with people hidden, and the names back in the reply. */
  const hiding = (words: string) => {
    const names = newNames();
    return { text: mask(words, spends(), names), back: <T>(reply: T) => unmask(reply, names) };
  };

  // Each new line, and each hush, ends whatever was being said or fetched before it.
  let turn = 0;
  let playing: Playing | undefined;
  let fetching: AbortController[] = [];
  type VoiceReady = { bytes: Uint8Array } | { stream: ReadableStream<Uint8Array> };
  const prefetched = new Map<string, { abort: AbortController; ready: Promise<VoiceReady | undefined> }>();
  const hush = () => {
    turn++;
    fetching.forEach((f) => f.abort());
    fetching = [];
    for (const p of prefetched.values()) p.abort.abort();
    prefetched.clear();
    playing?.stop();
    playing = undefined;
    phoneVoice.hush();
  };
  // Short-TTL in-memory caches so repeating the exact same text question, price lookup or spoken line doesn't hit the server twice.
  const TEXT_TTL_MS = 2 * 60_000;
  const SHOP_TTL_MS = 3 * 60_000;
  const remember = <T>(cache: Map<string, { at: number; value: Promise<T> }>, key: string, ttl: number, max: number, run: () => Promise<T>): Promise<T> => {
    const now = Date.now();
    const hit = cache.get(key);
    if (hit && now - hit.at < ttl) return hit.value;
    if (cache.size >= max) cache.delete(cache.keys().next().value!);
    const value = run().catch((e) => { if (cache.get(key)?.value === value) cache.delete(key); throw e; });
    cache.set(key, { at: now, value });
    return value;
  };
  const understandCache = new Map<string, { at: number; value: Promise<Intent> }>();
  const shopCache = new Map<string, { at: number; value: Promise<{ events: ShopEvent[]; result: ShopResult }> }>();
  const voiceCache = new Map<string, Uint8Array>();
  const cacheVoice = (key: string, bytes: Uint8Array) => {
    if (!bytes.length) return;
    if (voiceCache.size >= 20) voiceCache.delete(voiceCache.keys().next().value!);
    voiceCache.set(key, bytes);
  };

  /** Part of a line as an MP3 (or live stream on browsers with MediaSource). Nothing means the phone's own voice should say it. */
  const fetchVoice = (line: Out<{ text: string; lang: Lang }>, ms: number, abort: AbortController): Promise<VoiceReady | undefined> => {
    const key = `${line.lang}:${line.text}`;
    const hit = voiceCache.get(key);
    if (hit) return Promise.resolve({ bytes: hit });
    const streaming = typeof audio.playStream === 'function';
    return post('/v1/speak', jsonOut(line), ms, async (r): Promise<VoiceReady | undefined> => {
      if (r.status === 204) return undefined;
      if (/text|json/.test(r.headers.get('content-type') ?? '')) throw new Error('A page came instead of sound');
      if (streaming && r.body) return { stream: r.body };
      const bytes = new Uint8Array(await r.arrayBuffer());
      cacheVoice(key, bytes);
      return bytes.length ? { bytes } : undefined;
    }, abort.signal, undefined, streaming ? (streamed as unknown as typeof fetch) : fetch).catch(() => undefined);
  };

  const voice = (line: Out<{ text: string; lang: Lang }>, ms: number) => {
    const key = `${line.lang}:${line.text}`;
    const hit = voiceCache.get(key);
    if (hit) return Promise.resolve({ bytes: hit } as VoiceReady);
    const abort = new AbortController();
    fetching.push(abort);
    return fetchVoice(line, ms, abort);
  };

  return {
    mode: 'live',
    listen(lang, events) {
      // Nothing of theirs goes in an address, because servers log those.
      const endpoint = url.replace(/^http/, 'ws') + '/v1/listen?lang=' + lang;
      // React Native accepts headers in the third argument. Never put the token in a URL.
      const NativeSocket = WebSocket as new (url: string, protocols?: string[], options?: { headers: Record<string, string> }) => WebSocket;
      const socket = new NativeSocket(endpoint, undefined, token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);
      let closed = false;
      const finish = (complete: boolean) => {
        if (closed) return;
        closed = true;
        clearTimeout(timer);
        socket.close();
        events.closed(complete);
      };
      const timer = setTimeout(() => finish(false), 35_000);
      socket.onopen = () => { if (!closed) events.ready(); };
      socket.onmessage = ({ data }) => {
        if (closed) return;
        let value;
        try { value = JSON.parse(String(data)); } catch { return finish(false); }
        if (typeof value?.text !== 'string' || !['transcript.partial', 'transcript.final'].includes(value.event)) return finish(false);
        events.words(value.text, value.event === 'transcript.final');
      };
      socket.onerror = () => finish(false);
      socket.onclose = ({ code }) => finish(code === 1000);
      return { send: pcm => socket.send(pcm), end: () => socket.send('{"event":"end"}'), cancel: () => finish(false) };
    },
    hear: async (clip, lang) => post('/v1/hear', clipOut(await audio.uploadPart(clip), lang, terms()), HEAR_MS, async (r) => ((await r.json()) as { heard: string }).heard.trim()),
    understand: async (words, lang, cats) => {
      const { text, back } = hiding(words);
      const key = JSON.stringify([lang, text, cats.map((c) => [c.id, c.name])]);
      const read = await remember(understandCache, key, TEXT_TTL_MS, 24, () => post('/v1/purchase', purchaseOut(text, lang, cats), WORDS_MS, (r) => r.json() as Promise<Intent>));
      return { ...back(read), heard: words };
    },
    notice: (request, signal) => post('/v1/notice', jsonOut(request), AGENT_MS, (r) => r.json(), signal),
    recap: (request, signal) => post('/v1/recap', jsonOut(request), AGENT_MS, (r) => r.json(), signal),
    story: (request, signal) => post('/v1/story', jsonOut(request), AGENT_MS, (r) => r.json(), signal),
    agent: (request, signal, onLead) => {
      if (!onLead) return post('/v1/agent', jsonOut(request), AGENT_MS, (r) => r.json() as Promise<AgentReply>, signal);
      return post('/v1/agent', jsonOut(request), AGENT_MS, async (r) => {
        if (!(r.headers.get('content-type') ?? '').includes('application/x-ndjson') || !r.body) return r.json() as Promise<AgentReply>;
        const reader = r.body.getReader();
        const decoder = new TextDecoder();
        let rest = '';
        let reply: AgentReply | undefined;
        for (;;) {
          const { done, value } = await reader.read();
          const lines = (rest + (value ? decoder.decode(value, { stream: true }) : decoder.decode())).split('\n');
          rest = done ? '' : lines.pop()!;
          for (const line of lines) {
            if (!line) continue;
            const ev = JSON.parse(line) as { event: string; text?: string; reply?: AgentReply; status?: number; error?: string; retryable?: boolean };
            if (ev.event === 'lead' && ev.text) onLead(ev.text);
            else if (ev.event === 'reply' && ev.reply) reply = ev.reply;
            else if (ev.event === 'error') {
              const status = ev.status ?? 500;
              const why: Trouble | undefined = status === 429 && ev.retryable === false ? 'limit' : status === 429 || status >= 500 ? 'busy' : undefined;
              throw Object.assign(new Error(ev.error ?? `${status}`), { code: status, why });
            }
          }
          if (done) break;
        }
        if (!reply) throw new Error('/v1/agent ended early');
        return reply;
      }, signal, { Accept: 'application/x-ndjson' }, streamed as unknown as typeof fetch);
    },
    prepare: (ask, signal) => post('/v1/prepare', prepareOut(ask), WORDS_MS, (r) => r.json() as Promise<Prepared>, signal),
    form: (ask, signal) => post('/v1/form', askFormOut(ask), WORDS_MS, (r) => r.json() as Promise<Formed>, signal),
    search: (request, signal) => post('/v1/search', jsonOut(request), HEAR_MS, (r) => r.json() as Promise<{ found: Found[] }>, signal),
    answer: async (words, lang, asked) => {
      const { text, back } = hiding(words);
      return { ...back(await post('/v1/answer', answerOut(text, lang, asked), WORDS_MS, (r) => r.json() as Promise<Answered>)), heard: words };
    },
    async places(names) {
      if (!names.length) return [];
      return post('/v1/places', placesOut(names), HEAR_MS, async (r) => {
        const body = await r.json() as { places: PlaceMatch[] };
        if (!Array.isArray(body?.places)) throw new Error('Invalid places reply');
        return body.places;
      });
    },
    async shop(ask, lang, facts, onEvent) {
      const names = newNames();
      const body = shopOut(ask, lang, facts, spends(), names);
      const tell = (e: ShopEvent) => onEvent?.(unmask(e, names));
      const key = JSON.stringify([lang, ask.kind === 'text' ? mask(ask.text, spends(), names) : ask.job, facts]);
      const cached = shopCache.get(key);
      if (cached && Date.now() - cached.at < SHOP_TTL_MS) {
        const { events, result } = await cached.value;
        events.forEach(tell);
        return unmask(result, names);
      }
      const events: ShopEvent[] = [];
      const run = async () => {
        const abort = new AbortController();
        const timer = setTimeout(() => abort.abort(), SHOP_MS);
        try {
          const r = await streamed(`${url}/v1/shop`, { method: 'POST', body, signal: abort.signal, headers: { Accept: 'application/x-ndjson', ...(token ? { Authorization: `Bearer ${token}` } : null) } });
          if (!r.ok || !r.body) throw new Error(`/v1/shop ${r.status}`);
          const reader = r.body.getReader();
          const text = new TextDecoder();
          let rest = '';
          let result: ShopResult | undefined;
          for (;;) {
            const { done, value } = await reader.read();
            const lines = (rest + (value ? text.decode(value, { stream: true }) : '')).split('\n');
            rest = done ? '' : lines.pop()!;
            for (const line of lines) {
              if (!line) continue;
              const event = JSON.parse(line) as ShopEvent;
              events.push(event);
              if (event.type === 'result') result = event.result;
              tell(event);
            }
            if (done) break;
          }
          if (!result) throw new Error('/v1/shop ended early');
          return { events, result };
        } finally {
          clearTimeout(timer);
        }
      };
      return unmask((await remember(shopCache, key, SHOP_TTL_MS, 12, run)).result, names);
    },
    hush,
    prefetch(text, lang, here) {
      if (here || Date.now() - lost < LOST_MS) return;
      const line = voiceOut(text, lang, spends());
      if (!line) return;
      const key = `${line.lang}:${line.text}`;
      if (voiceCache.has(key) || prefetched.has(key)) return;
      if (prefetched.size >= 4) {
        const oldest = prefetched.keys().next().value!;
        prefetched.get(oldest)?.abort.abort();
        prefetched.delete(oldest);
      }
      const abort = new AbortController();
      prefetched.set(key, { abort, ready: fetchVoice(line, VOICE_MS, abort) });
    },
    async speak(text, lang, here) {
      const lines = here || Date.now() - lost < LOST_MS ? [] : inTwo(text).map((part) => ({ part, line: voiceOut(part, lang, spends()) }));
      const firstKey = lines[0]?.line ? `${lines[0].line.lang}:${lines[0].line.text}` : undefined;
      const reused = firstKey ? prefetched.get(firstKey) : undefined;
      if (reused && firstKey) prefetched.delete(firstKey);
      hush();
      if (!lines.length || lines.some((x) => !x.line)) {
        reused?.abort.abort();
        return phoneVoice.speak(text, lang);
      }
      const mine = turn;
      if (reused) fetching.push(reused.abort);
      const parts = lines.map(({ part, line }, i) => ({
        part,
        key: `${line!.lang}:${line!.text}`,
        mp3: i === 0 && reused ? reused.ready : voice(line!, i ? REST_MS : VOICE_MS),
      }));
      for (const { part, key, mp3 } of parts) {
        const ready = await mp3;
        if (mine !== turn) {
          if (ready && 'stream' in ready) void ready.stream.cancel().catch(() => {});
          return;
        }
        try {
          if (!ready) throw new Error('No voice for this part');
          let started: Playing | undefined;
          if ('stream' in ready) {
            started = await audio.playStream?.(ready.stream, (bytes) => cacheVoice(key, bytes));
            if (!started) {
              const bytes = new Uint8Array(await new Response(ready.stream).arrayBuffer());
              cacheVoice(key, bytes);
              if (!bytes.length) throw new Error('No voice for this part');
              started = await audio.playMp3(bytes);
            }
          } else {
            started = await audio.playMp3(ready.bytes);
          }
          if (mine !== turn) return started.stop();
          playing = started;
          await started.done;
        } catch {
          if (mine === turn) await phoneVoice.speak(part, lang);
        }
        if (mine !== turn) return;
      }
    },
    async readDocument(file, kind, cats) {
      if (kind === 'statement' && !agreed()) throw new Error('AI is off');
      const part = kind === 'statement' ? file : await audio.uploadPart(file);
      // Expo's multipart encoder supports the in-memory PDF Blob even where RN fetch expects a file URI.
      const send = kind === 'statement' ? streamed as unknown as typeof fetch : fetch;
      const r = await post('/v1/documents', fileOut(part, kind, cats), READ_MS,
        (x) => x.json() as Promise<{ spends: Spend[]; partial?: boolean }>, undefined, undefined, send);
      return { spends: r.spends, partial: !!r.partial };
    },
  };
}
