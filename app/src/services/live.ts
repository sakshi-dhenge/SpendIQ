import { fetch as streamed } from 'expo/fetch';
import type { Answer } from '../brain/forAI.ts';
import type { Answered } from '../core/aboutAnswer.ts';
import type { ShopEvent, ShopResult } from '../core/shopping.ts';
import type { Intent, Lang, Spend } from '../core/types.ts';
import { playMp3, uploadPart } from '../voice/audio';
import type { Playing } from '../voice/player.ts';
import { phoneVoice } from './phoneVoice.ts';
import { merchantName, type Asked, type CategoryHint, type Coach, type PlaceMatch, type Said } from './types.ts';

/** Longer than the server's own limit of 16 seconds, with time to send the recording. */
const HEAR_MS = 21_000;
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

/** Our server, which holds the Sarvam key. It gets what was said or uploaded, and a sheet with no names, rupees or dates. It never gets the ledger. */
export function liveCoach(url: string, token?: string): Coach {
  /** The time limit covers reading the whole reply, not only its first byte. */
  async function post<T>(path: string, body: FormData | string, ms: number, read: (r: Response) => Promise<T>, abort = new AbortController()): Promise<T> {
    const timer = setTimeout(() => abort.abort(), ms);
    try {
      const r = await fetch(url + path, {
        method: 'POST',
        body,
        signal: abort.signal,
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : null), ...(typeof body === 'string' ? { 'Content-Type': 'application/json' } : null) },
      });
      if (!r.ok) throw new Error(((await r.json().catch(() => null)) as { error?: string } | null)?.error ?? `${path} ${r.status}`);
      return await read(r);
    } finally {
      clearTimeout(timer);
    }
  }

  async function saidForm(said: Said, lang: Lang, rest: Record<string, string>) {
    const form = new FormData();
    if (said.kind === 'text') form.append('text', said.text);
    else form.append('audio', await uploadPart(said.file));
    form.append('lang', lang);
    for (const [key, value] of Object.entries(rest)) form.append(key, value);
    return form;
  }
  const hints = (cats: CategoryHint[]) => ({ categories: JSON.stringify(cats.map(({ id, name }) => ({ id, name }))) });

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
  const routeCache = new Map<string, { at: number; value: Promise<Asked> }>();
  const understandCache = new Map<string, { at: number; value: Promise<Intent> }>();
  const shopCache = new Map<string, { at: number; value: Promise<{ events: ShopEvent[]; result: ShopResult }> }>();
  const voiceCache = new Map<string, Uint8Array>();

  /** Part of a line as an MP3. Nothing means the phone's own voice should say it. */
  const voice = (text: string, lang: Lang, ms: number) => {
    const key = `${lang}:${text}`;
    const hit = voiceCache.get(key);
    if (hit) return Promise.resolve(hit);
    const abort = new AbortController();
    fetching.push(abort);
    return post('/v1/speak', JSON.stringify({ text, lang }), ms, async (r) => {
      if (r.status === 204) return undefined;
      const bytes = new Uint8Array(await r.arrayBuffer());
      if (bytes.length) {
        if (voiceCache.size >= 20) voiceCache.delete(voiceCache.keys().next().value!);
        voiceCache.set(key, bytes);
      }
      return bytes;
    }, abort).catch(() => undefined);
  };

  return {
    mode: 'live',
    listen(lang, events) {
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
    understand: async (said, lang, cats) => {
      const run = async () => post('/v1/purchase', await saidForm(said, lang, hints(cats)), HEAR_MS, (r) => r.json() as Promise<Intent>);
      if (said.kind !== 'text') return run();
      const key = `${lang}:${said.text.trim()}:${hints(cats).categories}`;
      return remember(understandCache, key, TEXT_TTL_MS, 24, run);
    },
    route: async (said, lang, cats, last) => {
      const fields = { ...hints(cats), ...(last && { last: JSON.stringify(last) }) };
      const run = async () => post('/v1/ask', await saidForm(said, lang, fields), HEAR_MS, (r) => r.json() as Promise<Asked>);
      if (said.kind !== 'text') return run();
      const key = JSON.stringify([lang, said.text.trim(), fields]);
      return remember(routeCache, key, TEXT_TTL_MS, 24, run);
    },
    answer: async (said, lang, asked) => post('/v1/answer', await saidForm(said, lang, { asked }), HEAR_MS, (r) => r.json() as Promise<Answered>),
    async places(names) {
      const batch = [...new Set(names.filter(merchantName))];
      if (!batch.length) return [];
      return post('/v1/places', JSON.stringify({ names: batch }), HEAR_MS, async (r) => {
        const body = await r.json() as { places: PlaceMatch[] };
        if (!Array.isArray(body?.places)) throw new Error('Invalid places reply');
        return body.places;
      });
    },
    advise: (sheet) => post('/v1/advise', JSON.stringify(sheet), HEAR_MS, (r) => r.json() as Promise<Answer>),
    async shop(ask, lang, facts, onEvent) {
      const payload = ask.kind === 'text' ? ask.text.trim() : JSON.stringify(ask.job, (k, v) => (k === 'assumedPack' ? undefined : v));
      const key = `${ask.kind}:${lang}:${payload}:${JSON.stringify(facts)}`;
      const cached = shopCache.get(key);
      if (cached && Date.now() - cached.at < SHOP_TTL_MS) {
        const { events, result } = await cached.value;
        events.forEach((e) => onEvent?.(e));
        return result;
      }
      const events: ShopEvent[] = [];
      const run = async () => {
        const form = new FormData();
        form.append(ask.kind, payload);
        form.append('lang', lang);
        form.append('facts', JSON.stringify(facts));
        const abort = new AbortController();
        const timer = setTimeout(() => abort.abort(), SHOP_MS);
        try {
          const r = await streamed(`${url}/v1/shop`, { method: 'POST', body: form, signal: abort.signal, headers: { Accept: 'application/x-ndjson', ...(token ? { Authorization: `Bearer ${token}` } : null) } });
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
              onEvent?.(event);
            }
            if (done) break;
          }
          if (!result) throw new Error('/v1/shop ended early');
          return { events, result };
        } finally {
          clearTimeout(timer);
        }
      };
      return (await remember(shopCache, key, SHOP_TTL_MS, 12, run)).result;
    },
    hush,
    async speak(text, lang, here) {
      hush();
      if (here) return phoneVoice.speak(text, lang);
      const mine = turn;
      const parts = inTwo(text).map((part, i) => ({ part, mp3: voice(part, lang, i ? REST_MS : VOICE_MS) }));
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
      const form = await saidForm({ kind: 'text', text: '' }, 'en-IN', hints(cats));
      form.delete('text');
      form.append('file', await uploadPart(file));
      form.append('kind', kind);
      const r = await post('/v1/documents', form, READ_MS, (x) => x.json() as Promise<{ spends: Spend[]; partial?: boolean }>);
      return { spends: r.spends, partial: !!r.partial };
    },
  };
}
