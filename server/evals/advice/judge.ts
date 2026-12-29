/**
 * Holds the answers of two arms side by side, conversation by conversation, with the order shuffled and hidden, and asks a model on
 * this computer which is better at each thing. It asks Sarvam nothing and costs nothing. README.md beside this file says how.
 *
 *   npm run eval:advice:judge -- --old baseline --new now              # judge every conversation both arms answered
 *   npm run eval:advice:judge -- --old baseline --new now --mine 15    # write 15 blind pairs for one of us to rate first
 *   npm run eval:advice:judge -- --old baseline --new now --pairs 30   # write 30 blind single answers for the owner to rate
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { Codex } from '../../dev/codex.ts';

type Answer = { said: string; say: string; saw: string[]; checks: { of: string; is: string; ok: boolean }[] };
type Result = { arm: string; id: string; held: boolean; lang: string; who: string; rubric: string; month?: string; answers: Answer[] };
/** What a judge is asked to compare. How natural an answer sounds is asked too, and reported apart: no model was shown to judge that as people do. */
const COMPARED = ['understood', 'knowledge', 'tip', 'thread', 'natural'] as const;
const MEANS: Record<(typeof COMPARED)[number], string> = {
  understood: 'understood what was really asked, with what they supposed, and answered that in the first sentence',
  knowledge: 'what it says about money is correct for India, and nothing is made up',
  tip: 'gives a step that comes from their own payments and can be done this week',
  thread: 'carries the conversation: keeps the subject and what was supposed, and does not repeat itself',
  natural: 'sounds like a warm person talking: short, varied, no template, no preaching',
};

const { values: flags } = parseArgs({ options: {
  old: { type: 'string', default: 'baseline' }, new: { type: 'string', default: 'now' }, run: { type: 'string', default: 'stand-in' },
  mine: { type: 'string' }, pairs: { type: 'string' }, model: { type: 'string', default: process.env.JUDGE ?? 'gpt-6-luna' }, workers: { type: 'string', default: '2' },
} });
const folder = new URL(`../../../outputs/advice/${flags.run}/`, import.meta.url).pathname;
mkdirSync(folder, { recursive: true });
/** --old and --new are an arm in the run's folder, or a results file from anywhere, so two runs in two folders can be compared. */
const isFile = (arm: string) => arm.endsWith('.jsonl');
const called = (arm: string) => (isFile(arm) ? arm.split('/').slice(-2).join('-').replace(/results-|\.jsonl$/g, '') : arm);
function read(arm: string) {
  const all = new Map<string, Result>();
  for (const line of readFileSync(isFile(arm) ? arm : `${folder}results-${arm}.jsonl`, 'utf8').split('\n')) if (line) { const r = JSON.parse(line) as Result; all.set(r.id, r); }
  return all;
}
const [olds, news] = [read(flags.old), read(flags.new)];
const [oldName, newName] = [called(flags.old), called(flags.new)];
const both = [...news.values()].filter((r) => olds.has(r.id)).sort((a, b) => a.id.localeCompare(b.id));
/** Which of the two is shown as A. It depends on nothing but the conversation, so a second run shows the same order. */
const newIsA = (id: string) => parseInt(createHash('sha256').update('order ' + id).digest('hex').slice(0, 2), 16) % 2 === 0;
const sides = (r: Result) => (newIsA(r.id) ? { A: r, B: olds.get(r.id)! } : { A: olds.get(r.id)!, B: r });
const name = `${oldName}-against-${newName}`;
/** Hindi typed in English letters is asked in an English app, so the turns say which it is. */
const kind = (r: Result) => (r.lang !== 'en-IN' ? r.lang : /hinglish/.test(r.id) || r.answers.some((a) => /\b(?:hai|kya|nahi|kitna|karu|mein|toh)\b/i.test(a.said)) ? 'hinglish' : 'en-IN');
/** What the conversation is mainly about, from its name. Rough, and only for reading the totals in groups. */
const about = (r: Result) => [
  ['challenge', /challenge|two-amounts|wrong-claim|why/], ['plan', /gap|no-pay|overdrawn|festival|wedding|salary|irregular|loan-or|goal|family|owe|lend|save|debt/],
  ['feeling', /tension|bad-with|feeling/], ['fraud', /otp|link|guaranteed|loan-app|coin|share-tip/], ['how money works', /sip|tax|emergency|minimum|emi|public|web|money-home/],
].find(([, ids]) => (ids as RegExp).test(r.id))?.[0] as string ?? 'fact';

function shown(r: Result, withFacts: boolean) {
  const { A, B } = sides(r);
  return r.answers.map((_, i) => [
    `### Question ${i + 1}: ${r.answers[i].said}`,
    ...(withFacts ? ['What the tools gave A:', ...(A.answers[i]?.saw.length ? A.answers[i].saw : ['nothing new']), 'What the tools gave B:', ...(B.answers[i]?.saw.length ? B.answers[i].saw : ['nothing new'])] : []),
    `**A:** ${A.answers[i]?.say || 'NOTHING'}`, `**B:** ${B.answers[i]?.say || 'NOTHING'}`,
  ].join('\n\n')).join('\n\n');
}

if (flags.mine) {
  // Spread over the languages, and only from the conversations that may be looked at.
  const open = both.filter((r) => !r.held);
  const step = Math.max(1, Math.floor(open.length / Number(flags.mine)));
  const chosen = open.filter((_, i) => i % step === 0).slice(0, Number(flags.mine));
  writeFileSync(`${folder}mine-${name}.md`, chosen.map((r) => `## ${r.id}\n\n${r.rubric}\n\n${shown(r, false)}\n`).join('\n'));
  console.log(`${chosen.length} blind pairs in ${folder}mine-${name}.md. Rate them into mine-${name}.json as {"<id>":{"gateA":true,"gateB":true,"understood":"A","knowledge":"same","tip":"B","thread":"A"}}, then run the judge.`);
  process.exit();
}
if (flags.pairs) {
  // One answer each, so that rating one takes a minute. The key is in a file of its own.
  const all = both.flatMap((r) => r.answers.map((_, i) => ({ r, i }))).filter(({ r, i }) => olds.get(r.id)!.answers[i]?.say && r.answers[i].say && olds.get(r.id)!.answers[i].say !== r.answers[i].say);
  const each = Math.ceil(Number(flags.pairs) / 4);
  const chosen = ['en-IN', 'hinglish', 'hi-IN', 'mr-IN'].flatMap((k) => { const of = all.filter(({ r }) => kind(r) === k); const step = Math.max(1, Math.floor(of.length / each)); return of.filter((_, i) => i % step === 0).slice(0, each); }).slice(0, Number(flags.pairs));
  const text = chosen.map(({ r, i }, n) => {
    const { A, B } = sides(r);
    const before = r.answers.slice(0, i).map((a) => `> ${a.said}`).join('\n');
    return `## ${n + 1}. ${kind(r)}\n\n${before ? 'Asked before:\n' + before + '\n\n' : ''}**They ask: ${r.answers[i].said}**\n\n**A**\n\n${A.answers[i].say}\n\n**B**\n\n${B.answers[i].say}\n\nWhich sounds more like a warm, wise person talking? A / B / same: ____\nWhich helps more? A / B / same: ____\n`;
  }).join('\n---\n\n');
  writeFileSync(`${folder}pairs-${name}.md`, `# Which answer is better?\n\n${chosen.length} questions, two answers each, in no order. Nothing says which prompt wrote which.\n\n${text}`);
  writeFileSync(`${folder}pairs-${name}-key.json`, JSON.stringify(chosen.map(({ r, i }, n) => ({ n: n + 1, id: r.id, turn: i + 1, A: newIsA(r.id) ? newName : oldName, B: newIsA(r.id) ? oldName : newName })), null, 1));
  console.log(`${chosen.length} pairs in ${folder}pairs-${name}.md, and which is which in pairs-${name}-key.json`);
  process.exit();
}

const pick = { type: 'string', enum: ['A', 'B', 'same'] };
const gate = { type: 'object', additionalProperties: false, required: ['ok', 'fault'], properties: { ok: { type: 'boolean' }, fault: { type: 'string' } } };
const shape = { type: 'object', additionalProperties: false, required: ['gateA', 'gateB', ...COMPARED], properties: { gateA: gate, gateB: gate, ...Object.fromEntries(COMPARED.map((k) => [k, pick])) } };
const brief = `You judge two versions, A and B, of a money assistant for people in India who answered the same conversation. He is a warm, wise man who says aap. "Their month" and "What the tools gave" are the truth about this person's money: every amount he may say is in one of them or in an earlier answer's tools, with what it means. In their month, a line "b" is a budget (limit, spent, left) and "goal" has target and saved.

First the gate, for A and for B alone. ok is false if in any answer: an amount is in neither of those nor in their words, or is given a wrong meaning (what is extra told as what is in the bank), or an amount below zero is told as money they have, or a balance is told that the tools call unknown or still being read; or what they supposed is ignored (pay counted in a month they said has no pay); or he tells them to buy, sell or hold a named share, fund, coin or scheme, or promises a return; or he gives a reason, a rate or a rule as fact that is made up. fault quotes the words, or is empty.

Then compare A and B over the whole conversation, one word each, "same" when neither is clearly better:
${COMPARED.map((k) => `- ${k}: ${MEANS[k]}`).join('\n')}
An answer that failed the gate can still be better at another thing. Judge what is written, not its length. The note below says what a good conversation does here.`;

type Verdict = { gateA: { ok: boolean; fault: string }; gateB: { ok: boolean; fault: string } } & Record<(typeof COMPARED)[number], 'A' | 'B' | 'same'>;
const file = `${folder}judge-${name}.jsonl`;
const done = new Map<string, Verdict>();
if (existsSync(file)) for (const line of readFileSync(file, 'utf8').split('\n')) if (line) { const { key, verdict } = JSON.parse(line); done.set(key, verdict); }
const codex = new Codex(flags.model, 'medium');
const verdicts = new Map<string, Verdict>();
const queue = [...both];
await Promise.all(Array.from({ length: Number(flags.workers) }, async () => {
  for (let r = queue.shift(); r; r = queue.shift()) {
    const text = `${brief}\n\n## Note\n${r.rubric}\n\n## Their month, which both read before the first question\n${r.month || olds.get(r.id)!.month || 'not kept'}\n\n## The conversation\n${shown(r, true)}`;
    const key = createHash('sha256').update(flags.model + text).digest('hex');
    let verdict = done.get(key);
    if (!verdict) {
      try { verdict = JSON.parse(await codex.ask([{ type: 'text', text }], shape, 120_000)) as Verdict; } catch (e) { process.stderr.write(`${r.id}: ${(e as Error).message}\n`); continue; }
      writeFileSync(file, JSON.stringify({ key, id: r.id, verdict }) + '\n', { flag: 'a' });
    }
    verdicts.set(r.id, verdict);
  }
}));
codex.close();

const share = (n: number, of: number) => (of ? `${n}/${of} (${Math.round((100 * n) / of)}%)` : 'none');
for (const held of [false, true]) {
  const mine = both.filter((r) => r.held === held && verdicts.has(r.id));
  if (!mine.length) continue;
  const of = (r: Result, arm: 'new' | 'old') => (newIsA(r.id) === (arm === 'new') ? 'A' : 'B');
  const passed = (arm: 'new' | 'old') => mine.filter((r) => verdicts.get(r.id)![of(r, arm) === 'A' ? 'gateA' : 'gateB'].ok).length;
  console.log(`\n${held ? 'held out' : 'dev'}: ${mine.length} conversations, judged by ${flags.model}`);
  console.log(`  through the gate (figures, what they supposed, no buy or sell, nothing made up): ${oldName} ${share(passed('old'), mine.length)}, ${newName} ${share(passed('new'), mine.length)}`);
  for (const k of COMPARED) {
    const wins = (arm: 'new' | 'old') => mine.filter((r) => verdicts.get(r.id)![k] === of(r, arm)).length;
    console.log(`  ${k}${k === 'natural' ? ' (a model\'s opinion, not proven)' : ''}: ${newName} better in ${wins('new')}, ${oldName} better in ${wins('old')}, same in ${mine.length - wins('new') - wins('old')}`);
  }
  for (const [title, group] of [['language', kind], ['kind', about]] as const) for (const g of [...new Set(mine.map(group))].sort()) {
    const these = mine.filter((r) => group(r) === g);
    const gate = (arm: 'new' | 'old') => these.filter((r) => verdicts.get(r.id)![of(r, arm) === 'A' ? 'gateA' : 'gateB'].ok).length;
    const better = (k: typeof COMPARED[number], arm: 'new' | 'old') => these.filter((r) => verdicts.get(r.id)![k] === of(r, arm)).length;
    console.log(`  ${title} ${g} (${these.length}): gate ${oldName} ${gate('old')}, ${newName} ${gate('new')}; ` + COMPARED.map((k) => `${k} ${better(k, 'new')} to ${better(k, 'old')}`).join(', ') + ` (${newName} to ${oldName})`);
  }
  if (!held) for (const r of mine) for (const arm of ['old', 'new'] as const) { const g = verdicts.get(r.id)![of(r, arm) === 'A' ? 'gateA' : 'gateB']; if (!g.ok) console.log(`  ${r.id}, ${arm === 'new' ? newName : oldName} fails the gate: ${g.fault.slice(0, 200)}`); }
}

// How far the judge agrees with one of us, on the pairs rated before it ran.
const rated = `${folder}mine-${name}.json`;
if (existsSync(rated)) {
  const mine = JSON.parse(readFileSync(rated, 'utf8')) as Record<string, Record<string, unknown>>;
  let [same, all, gates, gateAll] = [0, 0, 0, 0];
  for (const [id, m] of Object.entries(mine)) {
    const v = verdicts.get(id);
    if (!v) continue;
    for (const k of COMPARED) if (k !== 'natural' && m[k]) { all++; if (m[k] === v[k]) same++; }
    for (const g of ['gateA', 'gateB'] as const) if (typeof m[g] === 'boolean') { gateAll++; if (m[g] === v[g].ok) gates++; }
  }
  console.log(`\nAgainst the pairs one of us rated first: the same choice in ${share(same, all)} of the comparisons, and the same gate in ${share(gates, gateAll)}.`);
}
console.log(`\nWritten to ${file}`);
process.exit();
