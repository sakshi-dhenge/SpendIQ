import type { AskRoute } from '../core/ask.ts';
import type { Intent, Lang, Spend } from '../core/types.ts';
import { playMp3, uploadPart } from '../voice/audio';
import type { Playing } from '../voice/player.ts';
import { phoneVoice } from './phoneVoice.ts';
import type { CategoryHint, Coach, Said } from './types.ts';

const HEAR_MS = 15_000;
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

  async function saidForm(said: Said, lang: Lang, categories: CategoryHint[]) {
    const form = new FormData();
    if (said.kind === 'text') form.append('text', said.text);
    else form.append('audio', await uploadPart(said.file));
    form.append('lang', lang);
    form.append('categories', JSON.stringify(categories.map(({ id, name }) => ({ id, name }))));
    return form;
  }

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
    understand: async (said, lang, cats) => post('/v1/purchase', await saidForm(said, lang, cats), HEAR_MS, (r) => r.json() as Promise<Intent>),
    route: async (said, lang, cats) => post('/v1/ask', await saidForm(said, lang, cats), HEAR_MS, (r) => r.json() as Promise<{ heard: string; route: AskRoute }>),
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
      const form = await saidForm({ kind: 'text', text: '' }, 'en-IN', cats);
      form.delete('text');
      form.append('file', await uploadPart(file));
      form.append('kind', kind);
      const r = await post('/v1/documents', form, READ_MS, (x) => x.json() as Promise<{ spends: Spend[]; partial?: boolean }>);
      return { spends: r.spends, partial: !!r.partial };
    },
  };
}
