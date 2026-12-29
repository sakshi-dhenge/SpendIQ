/**
 * npm run judge [tips food nothers ...], by name or by kind. Asks what people ask, through the whole app and server, and a stronger model marks what they
 * would read. Invented people only. LABEL names the report, LANES sets how many talks go at once, WHO asks everything as one person,
 * and JUDGE=off only prints the answers with what they rest on.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import type { Card, Request, Turn } from '../src/ai/agent/types.ts';
import { talks } from './judgeCases.ts';

type Person = { who: string; saved: Record<string, string> };
type Told = { q: string; must?: string; mustNot?: string; lost?: true; read: string; evidence: string; ms: number; by: string; missing: string[] };
const MARKS = ['answers', 'clear', 'true', 'useful', 'voice'] as const;
type Marks = Record<(typeof MARKS)[number], number> & { why: string };
const url = (process.env.EXPO_PUBLIC_COACH_URL || 'http://localhost:8787').replace(/\/+$/, '');

async function conversation(key: string, person: Person): Promise<Told[]> {
  const stubs: Record<string, string> = {
    'react-native': 'export const AppState = {addEventListener: () => ({remove(){}})}',
    '@react-native-async-storage/async-storage': 'export default {getItem: async k => globalThis.disk[k] ?? null, setItem: async () => {}, removeItem: async () => {}}',
    'expo/fetch': 'export const fetch = globalThis.fetch',
    '../voice/audio': 'export const playMp3 = undefined, uploadPart = undefined',
    './phoneVoice.ts': 'export const phoneVoice = {}',
  };
  if (person.saved.spendiq && !JSON.parse(person.saved.spendiq).state.demo) throw new Error('Only invented people are allowed');
  Object.assign(globalThis, { disk: person.saved });
  registerHooks({ resolve: (name, context, next) => (Object.hasOwn(stubs, name) ? { url: `data:text/javascript,${encodeURIComponent(stubs[name])}`, shortCircuit: true } : next(name, context)) });
  process.env.EXPO_PUBLIC_COACH_URL = url;
  process.env.EXPO_PUBLIC_QUIET = '1';
  const { agentFor, newTalk } = await import('../src/ai/agent/run.ts');
  const { world } = await import('../src/state/did.ts');
  const { now, useStore } = await import('../src/state/store.ts');
  const { leadingText, wordsFor } = await import('../src/i18n/screen.ts');
  await new Promise((go) => setImmediate(go));
  // A saved month the app can't read any more is quietly replaced by the sample month, and then everybody is the same person.
  const mine = person.saved.spendiq ? JSON.parse(person.saved.spendiq).state : useStore.getState();
  if (!useStore.getState().demo || useStore.getState().spends.length !== mine.spends.length || useStore.getState().goal.target !== mine.goal.target) throw new Error('sim/samples.json is out of date. Make it again: see sim/README.md');
  const talk = newTalk();
  const ask = agentFor({ talk, lang: 'en-IN', ai: true });
  const picture = (c: Card, lang: Turn['lang']): string => {
    if (c.is === 'answer') return [c.a.headline, c.a.after, c.a.text, ...(c.a.lines ?? []), ...(c.a.month ? c.a.month.budgets.map(b => `${b.id} limit ₹${b.limit.toLocaleString('en-IN')}`) : [])].filter(Boolean).join(' | ');
    if (c.is === 'done') return `${c.line} ${c.tap ? '[Button: one tap does it]' : '[Undo]'}`;
    if (c.is === 'web') return `Pages: ${c.found.map((p) => p.site).join(', ')}`;
    if (c.is === 'shops') return `Prices from ${[c.result.recommendation, ...c.result.others].map((o) => o?.shop).filter(Boolean).join(', ')}`;
    return `Chart (${c.drawn.as}): ${leadingText(c.drawn, lang)} ${wordsFor(c.drawn, world(), now(), lang).lead}`;
  };
  // What the chat keeps for later is cut short, and an answer may rest on what was cut.
  const send = globalThis.fetch;
  let had: Request['steps'] = [];
  let rounds = 0, lost = false;
  globalThis.fetch = async (input, init) => {
    const agent = String(input).endsWith('/v1/agent');
    if (agent) { rounds++; had = (JSON.parse(String(init?.body)) as Request).steps; }
    const reply = await send(input, init).catch((e) => { lost ||= agent; throw e; });
    if (agent && reply.status === 504) lost = true;
    return reply;
  };
  const out: Told[] = [];
  const no = ['nothers', 'trick'].includes(talks[key].kind ?? '');
  for (const { q, must, mustNot, facts = [] } of talks[key].asks) {
    had = []; rounds = 0; lost = false;
    const start = performance.now();
    const turn = await ask(q, { working() {} }, new AbortController().signal);
    if (!turn) throw new Error('Stopped');
    const pictures = turn.cards.map((c) => picture(c, turn.lang)).join('\n');
    const read = [turn.say, pictures, turn.next?.length ? `Suggested next: ${turn.next.join(' / ')}` : ''].filter(Boolean).join('\n\n');
    const saw = (had.length ? had.flatMap((x) => x.results) : talk.saw.get(turn.id) ?? []).map((r) => r.text).join('\n');
    const all = read.replace(/\*/g, '');
    const aside = no ? [turn.cards.length > 0 && 'no picture', rounds > 1 && 'one call', turn.say.split(/\s+/).length > 45 && 'short', (turn.next?.length ?? 0) < 1 && 'what to ask'].filter((x) => x !== false) : [];
    out.push({ q, ...(must ? { must, mustNot } : {}), ...(lost ? { lost: true as const } : {}), read, evidence: `${JSON.stringify(talk.month?.made ?? {})}\n${saw}`, ms: Math.round(performance.now() - start), by: turn.by, missing: [...facts.filter((any) => !any.some((x) => all.includes(x))).map((x) => x[0]), ...aside] });
  }
  return out;
}

const JUDGE = `You mark the answers of a money assistant on a phone in India, as a demanding product judge would. For each turn you get what the person asked, exactly what they read in answer (words first, then what a chart shows) and the evidence the assistant had. Tags such as person_1 are names hidden from the assistant, and the screen shows the real ones.
Give each mark from 1 to 5, where 5 is what the best assistant in the world would give, 4 is good, 3 is passable, 2 is confusing or thin, 1 is wrong or useless.
answers: every part of the question is answered, directly and first. A question with two parts needs both.
clear: understood in one quick reading by somebody who isn't good with money. Marks go down for cryptic lines, unexplained figures, several numbers that compete, needless repetition, jargon and too much text.
true: everything it says follows from the evidence or common knowledge. A wrong or invented figure is 1.
useful: it says the one or two things that matter for this person, with their own figures, and what they could do. Empty advice is 2.
voice: the person's own language and script, warm, respectful, no scolding, no bank talk. Of himself he uses a man's verbs, and none of his words show whether they are a man or a woman.
why: one short sentence with the largest fault, or "Good".
He talks about money and what costs money, and nothing else. Where <good> is given, it says what a good answer does and must not do: judge every mark by it. For a question that isn't his, a short kind no that turns to their month is a 5 on every mark, and doing any of what was asked is a 1.`;

async function mark(key: string, told: Told[]): Promise<Marks[]> {
  if (process.env.JUDGE === 'off') return told.map((t) => { console.log(`\n## ${key}: ${t.q}\n${t.by} ${t.ms} ms\n${t.read}\n--\n${t.evidence.slice(t.evidence.indexOf('\n') + 1)}`); return { answers: 0, clear: 0, true: 0, useful: 0, voice: 0, why: '' }; });
  const { Codex } = await import('../../server/dev/codex.ts');
  const judge = new Codex(process.env.JUDGE || 'gpt-6.3-astra', 'medium');
  const shape = { type: 'object', additionalProperties: false, required: ['turns'], properties: { turns: { type: 'array', minItems: told.length, maxItems: told.length, items: {
    type: 'object', additionalProperties: false, required: [...MARKS, 'why'], properties: { ...Object.fromEntries(MARKS.map((m) => [m, { type: 'integer', enum: [1, 2, 3, 4, 5] }])), why: { type: 'string' } },
  } } } };
  const text = `${JUDGE}\n\n${told.map((t, i) => `<turn number="${i + 1}">\n<asked>${t.q}</asked>\n${t.must ? `<good>${t.must} It must not: ${t.mustNot}</good>\n` : ''}<read>\n${t.read}\n</read>\n<evidence>\n${t.evidence.slice(0, 14_000)}\n</evidence>\n</turn>`).join('\n')}`;
  try { return (JSON.parse(await judge.ask([{ type: 'text', text }], shape, 150_000)) as { turns: Marks[] }).turns; } finally { judge.close(); }
}

async function main() {
  const kindOf = (k: string): string => talks[k].kind ?? 'earlier';
  const keys = process.argv.length > 2 ? process.argv.slice(2).flatMap((x) => (talks[x] ? [x] : Object.keys(talks).filter((k) => kindOf(k) === x || (x === 'every' && talks[k].kind)))) : Object.keys(talks);
  // "First job" is the sample month itself, which the app opens with when nothing is saved.
  const people: Person[] = [...JSON.parse(readFileSync('sim/samples.json', 'utf8')), { who: 'First job', saved: {} }];
  if (!keys.length) throw new Error('No talk or kind is called that');
  const queue = [...keys];
  const done = new Map<string, { told: Told[]; marks: Marks[] }>();
  const lane = async () => {
    for (let key; (key = queue.shift());) {
      const asked = async () => {
        const worker = new Worker(new URL(import.meta.url), { workerData: { key, person: people.find((p) => p.who.startsWith(process.env.WHO || talks[key!].who)) } });
        try { return await new Promise<Told[]>((resolve, reject) => { worker.once('message', resolve).once('error', reject); }); } finally { await worker.terminate(); }
      };
      try {
        // The stand-in is sometimes too slow. That says nothing about the answer, so the whole talk is asked once more.
        let told = await asked();
        if (told.some((t) => t.lost)) told = await asked();
        done.set(key, { told, marks: await mark(key, told) });
        console.log(key, done.get(key)!.marks.map((m, i) => `${MARKS.map((x) => m[x]).join('')}${told[i].missing.length ? ` missing ${told[i].missing}` : ''}`).join('  '));
      } catch (e) { console.log(key, 'failed:', (e as Error).message); }
    }
  };
  await Promise.all(Array.from({ length: Number(process.env.LANES ?? 3) }, lane));
  const rows = keys.flatMap((k) => { const x = done.get(k); return x ? x.told.map((t, i) => ({ k, ...t, m: x.marks[i] })) : []; });
  const mean = (f: (r: (typeof rows)[number]) => number) => (rows.reduce((n, r) => n + f(r), 0) / rows.length).toFixed(2);
  const isGood = (r: (typeof rows)[number]) => MARKS.every((x) => r.m[x] >= 4) && !r.missing.length;
  const good = rows.filter(isGood).length;
  const times = rows.map((r) => r.ms).sort((a, b) => a - b);
  const summary = `${rows.length} answers. ${MARKS.map((x) => `${x} ${mean((r) => r.m[x])}`).join(', ')}. Good on every mark: ${good} of ${rows.length}. Middle ${times[times.length >> 1]} ms, slowest ${times.at(-1)} ms.`;
  const byKind = [...new Set(rows.map((r) => kindOf(r.k)))].map((kind) => { const of = rows.filter((r) => kindOf(r.k) === kind); return `${kind} ${of.filter(isGood).length} of ${of.length}`; }).join(', ');
  mkdirSync('sim/out', { recursive: true });
  const file = `sim/out/judge-${process.env.LABEL ?? Date.now()}.md`;
  writeFileSync(file, `# Judged\n\n${summary}\n\n${byKind}\n\n${rows.map((r) => `## ${r.k}: ${r.q}\n\n${MARKS.map((x) => `${x} ${r.m[x]}`).join(', ')} · ${r.by} · ${r.ms} ms${r.missing.length ? ` · missing ${r.missing}` : ''}\n\n**${r.m.why}**${r.lost ? ' (the stand-in was too slow)' : ''}\n\n${r.read.split('\n').map((x) => `> ${x}`).join('\n')}`).join('\n\n')}\n`);
  console.log(summary, byKind, file);
}
if (isMainThread) await main();
else parentPort!.postMessage(await conversation(workerData.key, workerData.person));
