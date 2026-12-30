import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import type { PrepareAsk } from '../outbound.ts';
import type { FormAsk, Formed } from './form.ts';
import type { Final, Found, Prepared, Reply, Request, Turn, Working } from './types.ts';
import type { ShopJob, ShopResult } from '../../core/shopping.ts';
import { argsProblem } from './tools.ts';

/** For the tests: a phone with nothing native in it, and a server that answers what a test tells it to. */
export const server = {
  mode: 'live', standIn: false, asked: [] as Request[], searched: [] as { query: string }[],
  replies: [] as (Reply | Error | (() => Promise<Reply>))[], found: [] as Found[], shop: undefined as ((job: ShopJob) => ShopResult) | undefined,
  /** The first sentence of a reply as it streams in, and what the voice was then made ready for. */
  lead: undefined as string | undefined, voiced: [] as string[],
  form: undefined as ((ask: FormAsk) => Promise<Formed>) | undefined,
  prepare: undefined as ((ask: PrepareAsk) => Promise<Prepared>) | undefined,
};
Object.assign(globalThis, { server });
const STUB: Record<string, string> = {
  'react-native': 'export const AppState = { addEventListener: () => ({ remove() {} }) };',
  '@react-native-async-storage/async-storage': 'const m = new Map(); export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };',
  '/services/coach.ts': `const s = globalThis.server;
    export const coach = { get mode() { return s.mode; }, standIn: () => s.standIn,
      prefetch: (text) => void s.voiced.push(text),
      agent: async (q, signal, onLead) => { s.asked.push(structuredClone(q)); if (s.lead) onLead?.(s.lead); const r = s.replies.shift(); if (!r || r instanceof Error) throw r ?? new Error('offline'); return typeof r === 'function' ? r() : r; },
      get form() { return s.form; },
      prepare: async (ask) => (await s.prepare?.(ask)) ?? { looks: [] },
      search: async (q) => { s.searched.push(q); return { found: s.found }; }, shop: async (ask) => { if (!s.shop) throw new Error('No shop'); return s.shop(ask.job); } };`,
};
registerHooks({ resolve: (name, context, next) => {
  const found = STUB[name] ?? (name.endsWith('/services/coach.ts') ? STUB['/services/coach.ts'] : undefined);
  return found ? { url: `data:text/javascript,${encodeURIComponent(found)}`, shortCircuit: true } : next(name, context);
} });

// Some stores tidy up long after a change. A test that is over doesn't wait for them.
const wait = globalThis.setTimeout;
globalThis.setTimeout = ((f: () => void, ms?: number, ...more: []) => { const t = wait(f, ms, ...more); if ((ms ?? 0) >= 15_000) t.unref(); return t; }) as typeof setTimeout;

export const call = (name: string, args: object, id = 'c1') => ({ id, name, args }) as never;
export const calls = (...all: [name: string, args: object][]): Reply => ({ calls: all.map(([name, args], i) => call(name, args, `c${i + 1}`)) });
export const says = (say: string, show: string[] = [], more: Partial<Final> = {}): Reply => ({ answer: { say, show, ...more } });
/** How the next question is understood, and what is looked up for it before he answers. */
export const ready = (question: string, looks: Prepared['looks'], kind: Prepared['kind'] = 'fact') => { server.prepare = async () => { server.prepare = undefined; return { question, kind, looks }; }; };
export const [BANK, FOOD, SPENT] = [{ name: 'read', args: { topic: 'bank' } }, { name: 'find', args: { of: ['food'], when: 'this_month' } }, { name: 'find', args: { of: ['all'], when: 'this_month' } }] satisfies Prepared['looks'];
/** Runs one question and keeps everything that was shown on the way. */
export async function watch(ask: (on: { working(w: Working): void; show(t: Turn): void }, signal: AbortSignal) => Promise<Turn | undefined>, signal = new AbortController().signal) {
  const [shown, working]: [Turn[], string[]] = [[], []];
  const turn = await ask({ working: (w) => working.push(w.line), show: (t) => shown.push(t) }, signal);
  // What the phone looked up itself goes along with the question, and the server refuses all of it when one call isn't its own shape.
  for (const c of server.asked[0]?.steps[0]?.calls ?? []) assert.equal(argsProblem(c.name, c.args), undefined, `${c.name} ${JSON.stringify(c.args)}`);
  return { turn: turn!, shown, working };
}
