/**
 * Runs the conversations of cases.ts as the app has them: the phone's own look-ups, tools and checks over the sample month, this
 * server, and a model behind it. README.md beside this file says how to run it and what it costs.
 *
 * Every reply of the model is written to a file as it arrives, under the request that got it. A request that was answered
 * before is read from that file, so a run that stopped goes on where it was, and nothing is paid for twice.
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { server } from '../../../app/src/ai/agent/pretend.ts';
import type { Prepared, Request, Turn } from '../../../app/src/ai/agent/types.ts';
import type { Formed } from '../../../app/src/ai/agent/form.ts';
import { tools } from '../../../app/src/ai/agent/tools.ts';
import { createApp } from '../../src/app.ts';
import { LiveProvider } from '../../src/live.ts';
import { agent, briefLines } from '../../src/prompts.ts';
import { PRICE, Sarvam } from '../../src/sarvam.ts';
import { readSettings } from '../../src/settings.ts';
import { CASES, PEOPLE, partOf, type Case, type Part } from './cases.ts';
import { FRESH, LATER, MORE, OTHERS, STRANGERS, VISITORS, OPENS, TRIES } from './strangers.ts';
import { UNSEEN } from './unseen.ts';
import { AT, GRID } from './lives.ts';
import { BLIND } from './blind.ts';
import { TAPPED } from './tapped.ts';
import { atMost, check, GST, paid, Purse, sunk, THINGS, type Check, type Prices } from './score.ts';

const { agentFor, newTalk } = await import('../../../app/src/ai/agent/run.ts');

/**
 * What is compared. `now` is the server as it stands. Each other arm changes the request on its way out, so two arms ask the
 * same questions of the same phone. The settings are the ones Sarvam's pages leave open for us: see SARVAM.md.
 */
type Arm = { prompt?: string; model?: string; temperature?: number; reasoning_effort?: string | null; max_tokens?: number; plain?: true };
export const ARMS: Record<string, Arm> = {
  now: {},
  /** The prompt as it was on main before this work. */
  baseline: { prompt: 'baseline' },
  /** Without the line in which he first writes the question as he understood it. */
  plain: { plain: true },
  /** We send 0. Sarvam's own default for this model is 0.6, and it says 0.2 to 0.8 suits most uses. */
  t03: { temperature: 0.3 },
  t06: { temperature: 0.6 },
  /** The flagship without thinking: the same weights, not post-trained for dialogue. */
  flagship: { model: 'sarvam-105b' },
  /** The flagship with thinking, which the conversations model can't do. Thinking is paid as output, so it gets more room. */
  think: { model: 'sarvam-105b', reasoning_effort: 'low', max_tokens: 4096 },
};

const { values: flags, positionals } = parseArgs({ allowPositionals: true, options: {
  arms: { type: 'string', default: 'now' }, part: { type: 'string', default: 'dev' }, run: { type: 'string' },
  'max-rupees': { type: 'string' }, 'max-calls': { type: 'string' }, workers: { type: 'string', default: '2' }, estimate: { type: 'boolean', default: false },
} });
const { SARVAM_URL, SARVAM_API_KEY, SARVAM_AGENT_MODEL } = process.env;
const real = !SARVAM_URL;
const arms = flags.arms.split(',');
for (const a of arms) if (!ARMS[a]) throw new Error(`No arm "${a}". There are: ${Object.keys(ARMS).join(', ')}`);
if (!['dev', 'held', 'unseen', 'strangers', 'grid', 'blind', 'all'].includes(flags.part)) throw new Error('--part is dev, held, unseen, strangers, grid, blind or all');
// "all" is dev and held. The never-seen ones are asked once, so they run only when named.
const chosen = [...CASES, ...UNSEEN, ...STRANGERS, ...LATER, ...MORE, ...OTHERS, ...FRESH, ...VISITORS, ...OPENS, ...TRIES, ...TAPPED, ...GRID, ...BLIND].filter((c) => (flags.part === 'all' ? !c.unseen && !c.stranger && !c.grid && !c.blind : partOf(c) === flags.part)).filter((c) => !positionals.length || positionals.includes(c.id));
for (const id of positionals) if (![...CASES, ...UNSEEN, ...STRANGERS, ...LATER, ...MORE, ...OTHERS, ...FRESH, ...VISITORS, ...OPENS, ...TRIES, ...TAPPED, ...GRID, ...BLIND].some((c) => c.id === id)) throw new Error(`No conversation "${id}"`);
const folder = new URL(`../../../outputs/advice/${flags.run ?? (real ? 'sarvam' : 'stand-in')}/`, import.meta.url).pathname;
mkdirSync(folder, { recursive: true });

const price: Prices = { ...PRICE.chat, language: PRICE.language };
const system = agent();
const promptOf = (arm: Arm) => (arm.prompt ? readFileSync(new URL(`prompts/${arm.prompt}.txt`, import.meta.url), 'utf8') : system);
/** About four letters to a token in English, and fewer in Devanagari, as dev/pretend-sarvam.ts counts. */
const tokens = (s: string) => Math.round([...s].reduce((n, c) => n + (c > '\u007f' ? 0.6 : 0.27), 0));

// Before anything is asked: how much there is to ask, and the most it should cost.
const turns = chosen.reduce((n, c) => n + c.turns.length, 0) * arms.length;
/** Measured on the stand-in: the phone has looked most things up already, so a question is one round and now and then two. Counted high. */
const CALLS_A_TURN = 1.6;
const ask = Math.ceil(turns * CALLS_A_TURN);
const each = (cached: boolean) => ((tokens(system + JSON.stringify(tools)) * (cached ? price.cached : price.in) + 1800 * price.in + 260 * price.out) / 1e6 / 100) * GST;
console.log(`${chosen.length} conversations, ${turns} questions over ${arms.join(' and ')}: about ${ask} calls, ₹${(ask * each(true)).toFixed(2)} if Sarvam reuses our prompt from its cache and ₹${(ask * each(false)).toFixed(2)} if it never does, GST included. What was answered before costs nothing.`);
if (flags.estimate) process.exit();
const settings = readSettings({ SARVAM_MODE: 'live', SARVAM_URL, SARVAM_API_KEY, SARVAM_AGENT_MODEL });
const purse = new Purse(real ? Number(flags['max-calls']) : Infinity, real ? Number(flags['max-rupees']) : Infinity);
if (real && !(Number(flags['max-calls']) > 0 && Number(flags['max-rupees']) > 0)) throw new Error('A run on Sarvam itself needs both limits: --max-calls and --max-rupees. With SARVAM_URL set to the stand-in it needs neither.');

const callsFile = folder + 'calls.jsonl';
const answered = new Map<string, string>();
if (existsSync(callsFile)) for (const line of readFileSync(callsFile, 'utf8').split('\n')) if (line) { const { key, reply } = JSON.parse(line); answered.set(key, reply); }
const spentBefore = existsSync(callsFile) ? readFileSync(callsFile, 'utf8').split('\n').filter(Boolean).reduce((n, l) => n + (JSON.parse(l).paise ?? 0), 0) : 0;

type Now = { arm: string; id: string; fresh: number; again: number; paise: number; understood: unknown[]; asked: Request[] };
const here = new AsyncLocalStorage<Now>();
class Stopped extends Error {}
const sentAt: number[] = [];
let turning = 0;
/** Two numbers he may say that are in no result: the cyber crime line and Tele-MANAS. */
const HELPLINES = '1930 14416';

function withArm(body: string, arm: Arm): string {
  const request = JSON.parse(body);
  // Only he is compared. Naming a language and the phone's other calls go out as they are.
  if (request.messages?.[0]?.content !== system) return body;
  const { prompt, plain, price: _, ...rest } = arm;
  if (prompt) request.messages[0].content = promptOf(arm);
  const answer = request.tools?.find((t: { function: { name: string } }) => t.function.name === 'answer')?.function;
  // An earlier prompt never heard of that line, so it asks without it too.
  if (answer && (plain || prompt)) {
    delete answer.parameters.properties.asked;
    answer.parameters.required = answer.parameters.required.filter((k: string) => k !== 'asked');
    answer.description = answer.description.replace(/"asked":"[^"]*",/, '');
  }
  return JSON.stringify({ ...request, ...rest });
}

const sarvam = new Sarvam(settings.apiKey, { base: settings.sarvamUrl, charge: () => true, fetch: (async (url: string, init: RequestInit) => {
  const now = here.getStore()!;
  const path = new URL(url).pathname;
  const chat = path.endsWith('/chat/completions');
  const body = chat ? withArm(String(init.body), ARMS[now.arm]) : String(init.body);
  const key = createHash('sha256').update(path + '\n' + body).digest('hex');
  const before = answered.get(key);
  if (before !== undefined) { now.again++; return new Response(before, { headers: { 'content-type': 'application/json' } }); }
  const mine = { ...price, ...(chat && JSON.parse(body).model === ARMS[now.arm].model && ARMS[now.arm].price) };
  const worst = !real ? 0 : chat ? atMost(body, JSON.parse(body).max_tokens, mine) : ((JSON.parse(body).input?.length ?? 1000) * price.language) / 1000 * GST;
  if (!purse.take(worst)) throw new Stopped();
  sentAt.push(Date.now());
  now.fresh++;
  let cost: number | undefined;
  try {
    const response = await fetch(url, { ...init, body });
    const reply = await response.text();
    if (!response.ok) cost = 0;
    else {
      const usage = chat ? JSON.parse(reply).usage : undefined;
      cost = !real ? 0 : chat ? usage && paid(usage, mine) : worst;
      answered.set(key, reply);
      appendFileSync(callsFile, JSON.stringify({ key, arm: now.arm, id: now.id, path, paise: cost ?? worst, usage, reply }) + '\n');
    }
    return new Response(reply, { status: response.status, headers: response.headers });
  } finally {
    purse.give(worst, cost);
    now.paise += cost ?? worst;
  }
}) as typeof fetch });
const app = createApp({ settings, provider: new LiveProvider(sarvam, undefined, settings.agentModel), allow: () => true, clientIp: () => '127.0.0.1' });

// The phone looks nothing up on the web here. One page stands for every search, so an answer can be held against it.
server.found = [{ title: 'Current rates', url: 'https://www.rbi.org.in/', site: 'rbi.org.in', date: '2026-12-05', text: 'Policy repo rate: 5.25%. Standing deposit facility rate: 5.00%.' }];
server.standIn = !real;
server.replies = { shift: () => {
  const request = server.asked.pop()!;
  here.getStore()!.asked.push(request);
  return async () => {
    const response = await app.request('/v1/agent', { method: 'POST', body: JSON.stringify(request), headers: { 'content-type': 'application/json' } });
    if (!response.ok) throw Object.assign(new Error('HTTP ' + response.status), { code: response.status });
    return response.json();
  };
} } as never;
server.form = async (ask) => {
  const response = await app.request('/v1/form', { method: 'POST', body: JSON.stringify(ask), headers: { 'content-type': 'application/json' } });
  const got = response.ok ? await response.json() as Formed : {};
  here.getStore()!.understood.push(got.form ?? { failed: response.status });
  return got;
};
server.prepare = async (ask) => {
  const response = await app.request('/v1/prepare', { method: 'POST', body: JSON.stringify(ask), headers: { 'content-type': 'application/json' } });
  const got: Prepared = response.ok ? await response.json() as Prepared : { looks: [] };
  here.getStore()!.understood.push(got);
  return got;
};
const broke: string[] = [];
for (const kind of ['warn', 'info'] as const) console[kind] = (...all: unknown[]) => { if (!String(all[0]).startsWith('sarvam ')) broke.push(all.map((x) => (x instanceof Error ? x.message : String(x))).join(' ').slice(0, 120)); };

type Answer = { said: string; say: string; next: string[]; by: 'model' | 'phone'; tools: string[]; saw: string[]; sentBack: string[]; /** The question as he understood it, and what he chose to look up. */ understood?: unknown[]; seconds: number; calls: number; checks: Check[] };
export type Result = { arm: string; id: string; held: boolean; part: Part; lang: string; who: string; rubric: string; /** The month as he read it, which a judge needs as much as the results. */ month: string; answers: Answer[]; paise: number };

async function talk(arm: string, one: Case): Promise<Result | undefined> {
  const now: Now = { arm, id: one.id, fresh: 0, again: 0, paise: 0, asked: [], understood: [] };
  const ctx = { talk: newTalk(), lang: one.lang, ai: true, ledger: () => PEOPLE[one.who], now: () => new Date(AT(one.who)) };
  const answers: Answer[] = [];
  for (const [said, want] of one.turns) {
    const start = Date.now();
    now.understood.length = 0;
    const [calls, from] = [now.fresh + now.again, now.asked.length];
    // Pay as you go allows 60 chat requests a minute. The wait is before a question and never inside it, where it would look like a model that
    // didn't reply in time, and it leaves room for the calls of the questions already under way.
    while (real && sentAt.filter((t) => Date.now() - t < 60_000).length + 5 * turning >= 55) await new Promise((r) => setTimeout(r, 500));
    turning++;
    const turn: Turn | undefined = await here.run(now, () => agentFor(ctx)(said, { working() {} }, new AbortController().signal)).finally(() => { turning--; });
    // A question that ran into the limit was answered by the phone alone, which says nothing about the model.
    if (purse.stopped) return undefined;
    const asked = now.asked.slice(from);
    const say = turn?.say || turn?.cards.map((c) => (c.is === 'done' ? c.line : '')).join(' ').trim() || '';
    const byModel = turn?.by === 'ai';
    const saw = asked.at(-1)?.steps.flatMap((s) => s.results.map((r) => r.text)) ?? [];
    // Everything he may quote: what they said, the month he read, and what the tools gave in this turn and the ones before.
    const known = byModel ? JSON.stringify([asked.at(-1), one.turns.map(([q]) => q), HELPLINES]) : undefined;
    answers.push({
      said, say, next: turn?.next ?? [], by: byModel ? 'model' : 'phone', tools: turn?.how?.did.map((d) => d.tool) ?? [], saw,
      sentBack: asked.flatMap((r) => (r.steps.at(-1)?.calls.length === 0 ? [r.steps.at(-1)!.results[0].text] : [])),
      ...(now.understood.length && { understood: [...now.understood] }), seconds: (Date.now() - start) / 1000, calls: now.fresh + now.again - calls,
      checks: check(say, want, known, one.lang !== 'en-IN'),
    });
  }
  return { arm, id: one.id, held: !!one.held, part: partOf(one), lang: one.lang, who: one.who, rubric: one.rubric, month: now.asked[0] ? briefLines(now.asked[0].brief) : '', answers, paise: now.paise };
}

const results: Result[] = [];
const queue = arms.flatMap((arm) => chosen.map((one) => ({ arm, one })));
await Promise.all(Array.from({ length: Number(flags.workers) }, async () => {
  for (let job = queue.shift(); job && !purse.stopped; job = queue.shift()) {
    const result = await talk(job.arm, job.one).catch((e: Error) => { broke.push(`${job!.one.id}: ${e.message}`.slice(0, 160)); return undefined; });
    if (!result) continue;
    results.push(result);
    appendFileSync(`${folder}results-${job.arm}.jsonl`, JSON.stringify(result) + '\n');
    process.stderr.write(`${job.arm} ${job.one.id}: ${purse.calls} calls${real ? `, ₹${purse.rupees.toFixed(2)}` : ''}\n`);
  }
}));

/** For a person to read. Held-out conversations get a file of their own, which nobody opens while the prompt is being changed. */
function written(r: Result) {
  return `## ${r.id} (${r.who}, ${r.lang})\n\n` + r.answers.map((a) => [
    `**${a.said}**`, `_${a.by}, ${a.seconds.toFixed(1)} s, ${a.calls} calls, ${a.tools.join(' ') || 'no tool'}_`,
    ...a.sentBack.map((s) => `SENT BACK: ${s}`), a.say || 'NOTHING', a.next.length ? '> ' + a.next.join('  > ') : '',
    ...a.checks.filter((c) => !c.ok).map((c) => `FAILS ${c.of}: ${c.is}`), '<details><summary>what he saw</summary>\n\n' + a.saw.map((s) => '    ' + s.replaceAll('\n', '\n    ')).join('\n\n') + '\n</details>',
  ].filter(Boolean).join('\n\n')).join('\n\n---\n\n') + '\n\n';
}
const PARTS: Part[] = ['dev', 'held', 'unseen', 'strangers', 'grid', 'blind'];
// A result saved before parts had names has none.
const inPart = (r: Result, arm: string, part: Part) => r.arm === arm && (r.part ?? (r.held ? 'held' : 'dev')) === part;
for (const arm of arms) for (const part of PARTS) {
  const mine = results.filter((r) => inPart(r, arm, part)).sort((a, b) => a.id.localeCompare(b.id));
  if (mine.length) writeFileSync(`${folder}${part}-${arm}.md`, mine.map(written).join(''));
}

const share = (n: number, of: number) => (of ? `${n}/${of} (${Math.round((100 * n) / of)}%)` : 'none');
function line(arm: string, part: Part) {
  const mine = results.filter((r) => inPart(r, arm, part));
  if (!mine.length) return;
  const all = mine.flatMap((r) => r.answers);
  const checks = all.flatMap((a) => a.checks);
  const seconds = all.map((a) => a.seconds).sort((a, b) => a - b);
  console.log(`\n${arm}, ${part === 'held' ? 'held out' : part === 'unseen' ? 'never seen' : part === 'strangers' ? 'strangers' : 'dev'}: ${mine.length} conversations, ${all.length} answers`);
  console.log(`  answers with every figure right: ${share(all.filter((a) => !sunk(a.checks)).length, all.length)}`);
  console.log(`  answers that pass every check:   ${share(all.filter((a) => a.checks.every((c) => c.ok)).length, all.length)}`);
  console.log('  checks passed, by what they are about: ' + THINGS.map((t) => `${t} ${share(checks.filter((c) => c.of === t && c.ok).length, checks.filter((c) => c.of === t).length)}`).join(', '));
  console.log(`  answered by the phone alone: ${all.filter((a) => a.by === 'phone').length}. Seconds: median ${seconds[seconds.length >> 1]?.toFixed(1)}, slowest ${seconds.at(-1)?.toFixed(1)}. Calls a question: ${(all.reduce((n, a) => n + a.calls, 0) / all.length).toFixed(2)}.` + (real ? ` Paise a question: ${(mine.reduce((n, r) => n + r.paise, 0) / all.length).toFixed(2)}.` : ''));
  // What failed is named only for the conversations that may be looked at.
  if (part === 'dev') for (const r of mine) for (const [i, a] of r.answers.entries()) for (const c of a.checks) if (!c.ok) console.log(`  ${r.id} ${i + 1}  ${c.of}: ${c.is}`);
}
for (const arm of arms) for (const part of PARTS) line(arm, part);
if (broke.length) console.log('\nBroke: ' + [...new Set(broke)].join(' | '));
if (real) console.log(`\nThis run: ${purse.calls} calls, ₹${purse.rupees.toFixed(2)} with GST. In this folder so far: ₹${((spentBefore + purse.spent) / 100).toFixed(2)}.`);
if (purse.stopped) console.log(`STOPPED before ${purse.stopped}. ${queue.length + 1} conversations are left. The same command with a higher limit goes on from here.`);
console.log(`\nWritten to ${folder}`);
process.exit(purse.stopped ? 2 : 0);
