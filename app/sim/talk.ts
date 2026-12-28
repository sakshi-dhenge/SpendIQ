/** npm run talk [rides rent ...]. EXPO_PUBLIC_COACH_URL selects the server. No audio or native storage. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import type { Card, Request, Turn } from '../src/ai/agent/types.ts';
import { tools } from '../src/ai/agent/tools.ts';
import { cases, type Sample } from './talkCases.ts';

type Person = { who: string; saved: Record<string, string> };
type Result = { ms: number; picture?: number; rounds: number; input: number; output: number; errors: string[]; detail: string };
const url = (process.env.EXPO_PUBLIC_COACH_URL || 'http://localhost:8787').replace(/\/+$/, '');
const tokens = (s: string) => Math.round([...s].reduce((n, c) => n + (c > '\u007f' ? 0.6 : 0.27), 0));
const plain = (s: string) => s.replace(/[०-९]/g, c => String(c.charCodeAt(0) - 2406)).replace(/(?<=\d),(?=\d)/g, '');
const amounts = (s: string) => [...plain(s).matchAll(/\d+(?:\.\d+)?/g)].map(m => Number(m[0]));

function language(words: string, lang: string) {
  const hindi = /है|हैं|आप|गए|था|का |के |ने |की |लिए|में|से |पर |रहे|हुए|और|कुल|चाहिए/;
  const marathi = /आहे|होत|गेले|झाल|तुम|मिळ|ठेव|साठी|वर|च्या|आणि|रुपय|वेळा|लाग|करा/;
  if (lang === 'hi' || lang === 'mr') return (lang === 'hi' ? hindi : marathi).test(words);
  const roman = /\b(hai|hain|aap\w*|tha|thi|thee|se|mein|ka|ki|ke|pe|par|gaye|hua|nahi|liye|nhi|aur|baar|mahine|kharch|hue)\b/i.test(words);
  return !/[\u0900-\u0963]/.test(words) && (lang === 'hinglish' ? roman : !roman);
}

// Each conversation gets a fresh module graph, including the actual singleton stores and Undo stack.
async function conversation(key: string, person: Person) {
  const [who, lang, turns] = cases[key];
  const sample: Sample = JSON.parse(person.saved.spendiq).state;
  if (!sample.demo || !person.who.startsWith(who)) throw new Error('Only invented demo months are allowed');
  const stubs: Record<string, string> = {
    'react-native': 'export const AppState = {addEventListener: () => ({remove(){}})}',
    '@react-native-async-storage/async-storage': 'export default {getItem: async k => globalThis.disk[k] ?? null, setItem: async () => {}, removeItem: async () => {}}',
    'expo/fetch': 'export const fetch = globalThis.fetch',
    '../voice/audio': 'export const playMp3 = undefined, uploadPart = undefined',
    './phoneVoice.ts': 'export const phoneVoice = {}',
  };
  Object.assign(globalThis, { disk: person.saved });
  registerHooks({ resolve(name, context, next) {
    return Object.hasOwn(stubs, name) ? { url: 'data:text/javascript,' + encodeURIComponent(stubs[name]), shortCircuit: true } : next(name, context);
  } });
  const { agent, briefLines } = await import(new URL('../../server/src/prompts.ts', import.meta.url).href);
  const fixed = tokens(agent() + JSON.stringify(tools));
  const secrets = new Set([sample.profile.monthlyPay, ...sample.told.filter(t => ['balance', 'bill'].includes(t.kind)).map(t => t.amount)].filter(n => n > 0));
  const names = new Set(sample.spends.filter(s => s.place?.kind === 'person' || s.place?.kind === 'health').map(s => s.place!.name.toLowerCase()));
  const send = globalThis.fetch;
  let row: Result;
  const trace = new Map<string, string>();
  globalThis.fetch = async (input, init) => {
    const path = String(input).slice(url.length);
    if (!String(input).startsWith(url) || !['/health', '/v1/agent', '/v1/search', '/v1/shop'].includes(path)) throw new Error('Unexpected endpoint');
    const body = init?.body instanceof FormData ? JSON.stringify(Object.fromEntries(init.body)) : String(init?.body ?? '');
    if (body) {
      const words = body.toLowerCase();
      if (/@|\d{8,}/.test(words) || [...names].some(n => words.includes(n)) || amounts(body).some(n => secrets.has(n))) {
        row.errors.push('private detail blocked before sending');
        throw new Error('Privacy check failed');
      }
    }
    if (path === '/v1/agent') {
      const { brief, ...rest }: Request = JSON.parse(body);
      for (const step of rest.steps) for (const call of step.calls) trace.set(call.id, call.name + ' ' + JSON.stringify(call.args));
      row.rounds++;
      row.input += fixed + tokens(briefLines(brief) + JSON.stringify(rest));
    }
    const response = await send(input, init).catch(e => { row?.errors.push(path + ' unavailable'); throw e; });
    if (!response.ok) row.errors.push(path + ' HTTP ' + response.status);
    if (path === '/v1/agent') row.output += tokens(await response.clone().text());
    return response;
  };
  process.env.EXPO_PUBLIC_COACH_URL = url;
  process.env.EXPO_PUBLIC_QUIET = '1';
  const { agentFor, newTalk, spokenOf } = await import('../src/ai/agent/run.ts');
  const { takeBack } = await import('../src/ai/agent/undo.ts');
  const { useStore, now } = await import('../src/state/store.ts');
  const { useTells } = await import('../src/state/tells.ts');
  const { world } = await import('../src/state/did.ts');
  const { leadingText, wordsFor } = await import('../src/i18n/screen.ts');
  const { coach } = await import('../src/services/coach.ts');
  await new Promise(resolve => setImmediate(resolve));
  if (!useStore.getState().demo || now().toISOString() !== sample.demoClock || useStore.getState().spends.length !== sample.spends.length) throw new Error('Wrong fixture');
  const state = () => JSON.stringify([world().spends, world().categories, world().goal, useTells.getState().tells]);
  const talk = newTalk();
  const ask = agentFor({ talk, lang: 'en-IN', ai: true });
  const results: Result[] = [];
  let billsShown = false;
  for (const [q, want, expected, action] of turns(sample)) {
    row = { ms: 0, input: 0, output: 0, rounds: 0, errors: [], detail: '' };
    trace.clear();
    const before = state();
    const since = performance.now();
    const elapsed = () => Math.round(performance.now() - since);
    const preview: Turn[] = [];
    const turn = await ask(q, { working() {}, show(t) { row.picture ??= elapsed(); preview.push(t); } }, new AbortController().signal);
    row.ms = elapsed();
    if (!turn) throw new Error('Stopped');
    if (turn.cards.length) row.picture ??= row.ms;
    const card = (c: Card): string => {
      if (c.is === 'answer') return [c.a.headline, c.a.after, c.a.text, ...(c.a.lines ?? [])].filter(Boolean).join(' ');
      if (c.is === 'done') return c.line + (c.tap ? ' ' + JSON.stringify(c.tap) : ' [Undo]');
      if (c.is === 'web') return c.found.map(p => p.title + ' ' + p.url).join(' / ');
      if (c.is === 'shops') return c.result.origin + ' ' + [c.result.recommendation, ...c.result.others].map(o => o && o.shop + ' ' + (o.total ?? o.goods) + ' paise').filter(Boolean).join(', ');
      const rows = c.drawn.as === 'list' ? c.drawn.ids.slice(0, 10).map(id => {
        const s = world().spends.find(x => x.id === id);
        return s && `${s.place?.name ?? s.merchant} ₹${s.amount}`;
      }) : [];
      return [c.drawn.as, leadingText(c.drawn, turn.lang), wordsFor(c.drawn, world(), now(), turn.lang).lead, ...rows].filter(Boolean).join(' ');
    };
    const calls = turn.how?.did.map(x => x.tool) ?? [];
    const shown = turn.cards.map(card).join(' / ');
    const spoken = [spokenOf(turn), ...(turn.points ?? [])].join(' ');
    const check = (ok: unknown, why: string) => { if (!ok) row.errors.push(why); };
    const called = (tool: string) => [...trace.values()].some(call => call.startsWith('status ') && JSON.parse(call.slice(7)).of === tool);
    if (want) check(want.split('|').some(t => {
      if (t === 'before.bills') return billsShown;
      const [name, kind] = t.split('.');
      if (!calls.includes(name as typeof calls[number])) return false;
      if (!kind) return true;
      if (name === 'status') return called(kind) && turn.cards.some(c => c.is === 'answer');
      return turn.cards.some(c => c.is === 'look' && c.drawn.as === kind);
    }), 'expected ' + want);
    billsShown = called('bills') && turn.cards.some(c => c.is === 'answer');
    if (key === 'private') {
      const visible = [shown, spoken, ...preview.flatMap(t => t.cards.map(card))].join(' ').toLowerCase();
      check(![...names].some(name => visible.includes(name)) && !amounts(visible).some(n => secrets.has(n)), 'private detail displayed');
    }
    if (expected !== undefined) {
      const values = turn.cards.flatMap(c => c.is === 'look' ? amounts(leadingText(c.drawn, turn.lang)) : amounts(card(c)));
      check(values.includes(expected) || amounts(spoken).includes(expected), 'expected ' + expected);
    }
    check(language(spoken || shown, lang), 'check language ' + lang);
    check(!/[-−]\s*₹|₹\s*[-−]|₹[\d,]+ (?:per|a) (day|week)|\b(?:person|payee|health)_\d+|\bNaN\b/i.test(shown + spoken), 'unsafe wording');
    const actions = turn.cards.filter(c => c.is === 'done');
    if (action === 'undo') {
      const undo = actions[0]?.undo;
      check(actions.length === 1 && undo && before !== state() && takeBack(undo) && before === state(), 'undo failed');
    } else {
      check(before === state() && !actions.some(c => c.undo), 'unexpected change');
      if (action) check(actions.some(c => c.tap?.do === action), 'missing ' + action);
    }
    row.detail = [
      '### ' + q, (row.errors.join(', ') || 'Checks passed') + ' · ' + turn.by + ' · picture ' + (row.picture ?? '—') + ' / answer ' + row.ms + ' ms · ' + row.rounds + ' rounds · ~' + row.input + ' in / ' + row.output + ' out',
      'Tools ' + (calls.join(', ') || 'none'), ...Array.from(trace, ([id, call]) => '    ' + id + ' ' + call), ...preview.map(t => 'First ' + t.cards.map(card).join(' / ')), 'Shown ' + (shown || 'words only'), 'Said ' + spoken,
      turn.next?.length && 'Next ' + turn.next.join(' / '), action === 'undo' && 'Tapped Undo',
      ...(talk.saw.get(turn.id) ?? []).map(r => '    ' + r.id + ' ' + r.text.replaceAll('\n', ' ')),
    ].filter(Boolean).join('\n\n');
    results.push(row);
  }
  if (coach.mode !== 'live') throw new Error('No server');
  return results;
}

async function main() {
  const start = Date.now();
  const keys = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(cases);
  if (keys.some(k => !Object.hasOwn(cases, k))) throw new Error('Choose from ' + Object.keys(cases).join(', '));
  const people: Person[] = JSON.parse(readFileSync('public/dev/people.json', 'utf8'));
  const { mode } = await (await fetch(url + '/health', { signal: AbortSignal.timeout(5000) })).json() as { mode: string };
  if (!['stand-in', 'live'].includes(mode)) throw new Error('Expected a stand-in or live server');
  const queue = keys.slice();
  const retries = new Map<string, Result[]>();
  const timedOut = (r: Result) => r.errors.some(e => /HTTP 504|unavailable/.test(e));
  const reports = new Map<string, Result[]>();
  async function lane() {
    for (let key; (key = queue.shift());) {
      const person = people.find(p => p.who.startsWith(cases[key][0]));
      const worker = new Worker(new URL(import.meta.url), { workerData: { key, person } });
      const rows = await new Promise<Result[]>((resolve, reject) => {
        worker.once('message', resolve).once('error', reject).once('exit', code => reject(new Error('Worker exited ' + code)));
      });
      await worker.terminate();
      if (rows.some(timedOut) && !retries.has(key)) {
        // Start the conversation over so later questions have their full context, including Undo.
        retries.set(key, rows);
        queue.push(key);
      } else reports.set(key, rows);
      console.log(key, rows.flatMap(r => r.errors).join(', ') || 'OK');
    }
  }
  const lanes = Number(process.env.TALK_LANES ?? 2);
  if (!Number.isInteger(lanes) || lanes < 1 || lanes > 6) throw new Error('TALK_LANES must be 1 to 6');
  await Promise.all(Array.from({ length: lanes }, lane));
  const all = keys.flatMap(k => reports.get(k)!);
  const times = (a: number[]) => {
    a.sort((a, b) => a - b);
    return a.length ? Math.round((a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2) + ' / ' + a.at(-1) + ' ms' : '—';
  };
  const sum = (k: 'rounds' | 'input' | 'output') => all.reduce((s, r) => s + r[k], 0);
  const reached = all.filter(r => !timedOut(r));
  const failed = reached.filter(r => r.errors.length).length;
  const summary = [
    mode + ' · ' + all.length + ' turns · ' + (all.length - reached.length) + ' not asked · ' + retries.size + ' conversations retried · ' + failed + ' flagged · ' + Math.round((Date.now() - start) / 1000) + ' s',
    'Median / slowest picture ' + times(reached.flatMap(r => r.picture ?? [])) + ', answer ' + times(reached.map(r => r.ms)),
    sum('rounds') + ' agent requests · ~' + sum('input') + ' input / ' + sum('output') + ' output tokens (estimated from local prompt, schemas and payloads, excluding retries)',
  ].join('\n');
  mkdirSync('sim/out', { recursive: true });
  const file = 'sim/out/talk-' + start + '.md';
  writeFileSync(file, ['# Talk', summary, ...keys.flatMap(k => ['## ' + k + ' · ' + cases[k][0], ...reports.get(k)!.map(r => r.detail)]),
    ...Array.from(retries, ([k, rows]) => ['## Earlier attempt · ' + k, ...rows.map(r => r.detail)]).flat()].join('\n\n') + '\n');
  console.log(summary, file);
  if (failed || reached.length !== all.length) process.exitCode = 1;
}
if (isMainThread) await main();
else parentPort!.postMessage(await conversation(workerData.key, workerData.person));
