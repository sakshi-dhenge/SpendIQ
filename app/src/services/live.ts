import { fetch as streamed } from 'expo/fetch';
import type { Answered } from '../core/aboutAnswer.ts';
import type { AskRoute } from '../core/ask.ts';
import type { ShopEvent, ShopResult } from '../core/shopping.ts';
import type { Intent, Lang, Spend } from '../core/types.ts';
import { playMp3, uploadPart } from '../voice/audio';
import type { Playing } from '../voice/player.ts';
import { phoneVoice } from './phoneVoice.ts';
import type { CategoryHint, Coach, Said } from './types.ts';

const HEAR_MS = 15_000;
/** Understanding the words, then the slowest shop with its one retry. */
const SHOP_MS = 20_000;
/** Reading a long statement really takes this long. */
const READ_MS = 95_000;
/** Past this, a slightly plainer voice now beats a better one late. */
const VOICE_MS = 3500;

/** Our server, which holds the Sarvam key. It gets what was said or uploaded, and never the ledger. */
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
  let fetching: AbortController | undefined;
  const hush = () => {
    turn++;
    fetching?.abort();
    playing?.stop();
    fetching = playing = undefined;
    phoneVoice.hush();
  };

  return {
    mode: 'live',
    understand: async (said, lang, cats) => post('/v1/purchase', await saidForm(said, lang, hints(cats)), HEAR_MS, (r) => r.json() as Promise<Intent>),
    route: async (said, lang, cats) => post('/v1/ask', await saidForm(said, lang, hints(cats)), HEAR_MS, (r) => r.json() as Promise<{ heard: string; route: AskRoute }>),
    answer: async (said, lang, asked) => post('/v1/answer', await saidForm(said, lang, { asked }), HEAR_MS, (r) => r.json() as Promise<Answered>),
    async shop(ask, lang, facts, onEvent) {
      const form = new FormData();
      form.append(ask.kind, ask.kind === 'text' ? ask.text : JSON.stringify(ask.job, (k, v) => (k === 'assumedPack' ? undefined : v)));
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
            if (event.type === 'result') result = event.result;
            onEvent?.(event);
          }
          if (done) break;
        }
        if (!result) throw new Error('/v1/shop ended early');
        return result;
      } finally {
        clearTimeout(timer);
      }
    },
    hush,
    async speak(text, lang) {
      hush();
      const mine = turn;
      try {
        fetching = new AbortController();
        const mp3 = await post('/v1/speak', JSON.stringify({ text, lang }), VOICE_MS, async (r) => (r.status === 204 ? undefined : new Uint8Array(await r.arrayBuffer())), fetching);
        if (mine !== turn) return;
        if (!mp3?.length) return phoneVoice.speak(text, lang);
        const started = await playMp3(mp3);
        if (mine !== turn) return started.stop();
        playing = started;
        await started.done;
      } catch {
        if (mine === turn) await phoneVoice.speak(text, lang);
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
