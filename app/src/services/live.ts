import { fetch as streamed } from 'expo/fetch';
import type { Found, Reply as AgentReply } from '../ai/agent/types.ts';
import { newNames, unmask } from '../ai/names.ts';
import { answerOut, clipOut, fileOut, jsonOut, mask, placesOut, purchaseOut, shopOut, termsOut, voiceOut } from '../ai/outbound.ts';
import type { Out } from '../ai/wire.ts';
import type { Answered } from '../core/aboutAnswer.ts';
import type { Ledger } from '../core/ask.ts';
import type { ShopEvent, ShopResult } from '../core/shopping.ts';
import type { Intent, Lang, Spend } from '../core/types.ts';
import { playMp3, uploadPart } from '../voice/audio';
import type { Playing } from '../voice/player.ts';
import { phoneVoice } from './phoneVoice.ts';
import type { Coach, PlaceMatch } from './types.ts';

/** Longer than the server's own limit of 16 seconds, with time to send the recording, and enough for the stand-in used in development. */
const HEAR_MS = 25_000;
/** `ai/agent/run.ts` gives up long before this on a live server. A stand-in takes this long. */
const AGENT_MS = 75_000;
/** Understanding the words, then the slowest shop with its one retry. */
const SHOP_MS = 20_000;
/** Reading a long statement really takes this long. */
const READ_MS = 95_000;
/** Past this, a slightly plainer voice now beats a better one late. */
const VOICE_MS = 3500;
/** The rest of the line is needed only once the first sentence has been heard. */
const REST_MS = 6000;

/** The first sentence and what follows it, so the first can be heard while the rest is still being made. */
function inTwo(text: string): string[] {
  const m = /^([^]*?(?<!\bRs)[.!?।])\s+(\S[^]*)$/.exec(text.trim());
  return m ? [m[1], m[2]] : [text];
}

/**
 * Our server, which holds the Sarvam key. `post` takes only what `ai/outbound.ts` made. `ledger` is there to know who to hide
 * in their words. Of it only the names of shops and budgets go with a recording, and only once they `agreed`.
 */
export function liveCoach(url: string, token?: string, ledger: () => Pick<Ledger, 'spends' | 'categories'> = () => ({ spends: [], categories: [] }), agreed = () => true): Coach {
  const spends = () => ledger().spends;
  const terms = () => termsOut(agreed() ? ledger() : { spends: [], categories: [] });
  /** The time limit covers reading the whole reply, not only its first byte. */
  async function post<T>(path: string, body: Out<FormData> | Out<string>, ms: number, read: (r: Response) => Promise<T>, { abort = new AbortController(), signal }: { abort?: AbortController; signal?: AbortSignal } = {}): Promise<T> {
    const stop = () => abort.abort();
    if (signal?.aborted) stop();
    signal?.addEventListener('abort', stop);
    const timer = setTimeout(stop, ms);
    try {
      const r = await fetch(url + path, {
        method: 'POST',
        body,
        signal: abort.signal,
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : null), ...(typeof body === 'string' ? { 'Content-Type': 'application/json' } : null) },
      });
      if (!r.ok) throw Object.assign(new Error(((await r.json().catch(() => null)) as { error?: string } | null)?.error ?? `${path} ${r.status}`), { code: r.status });
      return await read(r);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', stop);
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
  const hush = () => {
    turn++;
    fetching.forEach((f) => f.abort());
    fetching = [];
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

  /** Part of a line as an MP3. Nothing means the phone's own voice should say it. */
  const voice = (line: Out<{ text: string; lang: Lang }>, ms: number) => {
    const key = `${line.lang}:${line.text}`;
    const hit = voiceCache.get(key);
    if (hit) return Promise.resolve(hit);
    const abort = new AbortController();
    fetching.push(abort);
    return post('/v1/speak', jsonOut(line), ms, async (r) => {
      if (r.status === 204) return undefined;
      const bytes = new Uint8Array(await r.arrayBuffer());
      if (bytes.length) {
        if (voiceCache.size >= 20) voiceCache.delete(voiceCache.keys().next().value!);
        voiceCache.set(key, bytes);
      }
      return bytes;
    }, { abort }).catch(() => undefined);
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
    hear: async (clip, lang) => post('/v1/hear', clipOut(await uploadPart(clip), lang, terms()), HEAR_MS, async (r) => ((await r.json()) as { heard: string }).heard.trim()),
    understand: async (words, lang, cats) => {
      const { text, back } = hiding(words);
      const key = JSON.stringify([lang, text, cats.map((c) => [c.id, c.name])]);
      const read = await remember(understandCache, key, TEXT_TTL_MS, 24, () => post('/v1/purchase', purchaseOut(text, lang, cats), HEAR_MS, (r) => r.json() as Promise<Intent>));
      return { ...back(read), heard: words };
    },
    notice: (request, signal) => post('/v1/notice', jsonOut(request), AGENT_MS, (r) => r.json(), { signal }),
    story: (request, signal) => post('/v1/story', jsonOut(request), AGENT_MS, (r) => r.json(), { signal }),
    agent: (request, signal) => post('/v1/agent', jsonOut(request), AGENT_MS, (r) => r.json() as Promise<AgentReply>, { signal }),
    search: (request, signal) => post('/v1/search', jsonOut(request), HEAR_MS, (r) => r.json() as Promise<{ found: Found[] }>, { signal }),
    answer: async (words, lang, asked) => {
      const { text, back } = hiding(words);
      return { ...back(await post('/v1/answer', answerOut(text, lang, asked), HEAR_MS, (r) => r.json() as Promise<Answered>)), heard: words };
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
    async speak(text, lang, here) {
      hush();
      const lines = here ? [] : inTwo(text).map((part) => ({ part, line: voiceOut(part, lang, spends()) }));
      if (!lines.length || lines.some((x) => !x.line)) return phoneVoice.speak(text, lang);
      const mine = turn;
      const parts = lines.map(({ part, line }, i) => ({ part, mp3: voice(line!, i ? REST_MS : VOICE_MS) }));
      for (const { part, mp3 } of parts) {
        const bytes = await mp3;
        if (mine !== turn) return;
        try {
          if (!bytes?.length) throw new Error('No voice for this part');
          const started = await playMp3(bytes);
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
      const r = await post('/v1/documents', fileOut(await uploadPart(file), kind, cats), READ_MS, (x) => x.json() as Promise<{ spends: Spend[]; partial?: boolean }>);
      return { spends: r.spends, partial: !!r.partial };
    },
  };
}
