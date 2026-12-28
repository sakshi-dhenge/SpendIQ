import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Worker } from 'node:worker_threads';
import { rupees } from '../src/core/format.ts';
import { blind } from './blind.ts';
import { RULES, type Broken } from './months.ts';
import { mailTitle, type MailScores } from './once.ts';
import type { Job, Result } from './one.ts';
import { everyone } from './people.ts';
import { LESS, TITLE, type Miss, type Part, type Scores } from './score.ts';

const started = performance.now();
if (new Date(2026, 9, 1).getTimezoneOffset() !== -330) throw Error('Run this with npm run sim: the days are Indian ones, so it needs TZ=Asia/Kolkata');

const percent = ([n, of]: Part) => (of ? (n / of) * 100 : 0);
const shown = (p: Part) => `${percent(p).toFixed(1)}%`;
type Floor = Record<keyof Scores, number> & { mail: Record<keyof MailScores, number> };
/** The first six have their own floors, so the harder lives of the others can't hide it when theirs get worse. */
type Floors = Floor & { more: Floor; finance: { inEveryRun: boolean; caught: number; wrong: number }; insights: { found: number; true: number }; held: number };
const floors = JSON.parse(readFileSync(new URL('floors.json', import.meta.url), 'utf8')) as Floors;
/** Faults of the app that are waiting to be put right. A rule may break only as one of these says: `what` is a pattern for the words of the break. */
type Fault = { rule: Broken['rule']; who: string; what: string; why: string };
const faults = JSON.parse(readFileSync(new URL('known.json', import.meta.url), 'utf8')) as Fault[];
/** `npm run sim -- student` runs only the people with that word in their name, and `-- finance` the blind test and the two people it is about. */
const only = process.argv[2]?.toLowerCase() ?? '';
const finance = only === 'finance' || (!only && floors.finance.inEveryRun);
// The longest inbox first, so nobody is left running alone at the end.
const waiting = everyone(finance).map((p, i) => ({ i, who: p.who, long: p.inbox.length })).sort((a, b) => b.long - a.long).filter((x) => (only === 'finance' ? /salaried|freelancer/i.test(x.who) : x.who.toLowerCase().includes(only))).map((x) => x.i);
if (!waiting.length) throw Error(`Nobody here is called "${only}"`);
const results: Result[] = [];
const AT_ONCE = 4;
/** One person at a time in a thread, because the clock they live by is the whole thread's. A thread is kept, since starting the app's code is slow. */
await Promise.all(Array.from({ length: Math.min(AT_ONCE, waiting.length) }, async () => {
  const thread = new Worker(new URL('one.ts', import.meta.url));
  let [done, fail]: [(r: Result) => void, (e: Error) => void] = [() => {}, () => {}];
  thread.on('message', (r: Result) => done(r)).on('error', (e) => fail(e as Error));
  for (let i = waiting.shift(); i !== undefined; i = waiting.shift()) {
    const job: Job = { i, finance };
    results[i] = await new Promise<Result>((a, b) => { done = a; fail = b; thread.postMessage(job); });
  }
  await thread.terminate();
}));
const people = results.filter(Boolean);
const out = new URL('out/', import.meta.url);
mkdirSync(out, { recursive: true });
// Everything that broke, one line each, to find what a known fault should say.
writeFileSync(new URL('broken.jsonl', out), people.flatMap((p) => p.broken).map((b) => JSON.stringify(b)).join('\n'));
const isKnown = (b: Broken) => faults.find((f) => f.rule === b.rule && b.who.startsWith(f.who) && new RegExp(f.what).test(b.what));
const broken: Broken[] = people.flatMap((p) => p.broken).filter((b) => !isKnown(b));
const waits = new Set(people.flatMap((p) => p.broken).map(isKnown).filter((f) => f !== undefined));
const mended = faults.filter((f) => !waits.has(f) && people.some((p) => p.who.startsWith(f.who)) && (finance || f.rule !== 'apart'));

const keys = Object.keys(TITLE) as (keyof Scores)[];
const together = (of: Result[]) => Object.fromEntries(keys.map((k) => [k, of.reduce<Part>((n, p) => [n[0] + p.scores[k][0], n[1] + p.scores[k][1]], [0, 0])])) as Scores;
const total = together(people);
const SIX = 6;
const groups = [{ name: 'The first six', of: results.slice(0, SIX).filter(Boolean), floor: floors as Floor }, { name: 'The others', of: results.slice(SIX).filter(Boolean), floor: floors.more }].map((g) => {
  const scores = together(g.of);
  return { ...g, scores, low: only ? [] : keys.filter((k) => (LESS.has(k) ? percent(scores[k]) > g.floor[k] : percent(scores[k]) < g.floor[k])) };
});
const low = groups.flatMap((g) => g.low);

const mails = people.flatMap((p) => p.mail ?? []);
const mailSum = (key: 'letters' | 'both' | 'only' | 'payments') => mails.reduce((n, m) => n + m[key], 0);
const coverage = `${mailSum('letters')} emails, ${mailSum('payments')} payments (${mailSum('both')} told by both, ${mailSum('only')} email only), ${mails[0]?.ways ?? 0} orders each`;
const mail = groups.filter((g) => g.of.some((p) => p.mail)).flatMap((g) => (Object.keys(mailTitle) as (keyof MailScores)[]).map((k) => {
  const total = g.of.flatMap((p) => p.mail ?? []).map((m) => m.scores[k]).reduce<Part>((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
  const less = k === 'twice' || k === 'joined';
  const floor = g.floor.mail[k];
  const failed = !only && (!total[1] || (less ? percent(total) > floor : percent(total) < floor));
  return { failed, line: `${g.name}, ${mailTitle[k].toLowerCase()}  ${total[1] ? shown(total) : '—'} (${total.join('/')}, ${less ? '≤' : '≥'} ${floor}%)${failed ? ' ✗' : ''}` };
}));
const notes = mails.flatMap((m) => m.notes);
const grouped = new Map<string, Miss>();
for (const m of people.flatMap((p) => p.misses)) {
  // The amounts differ each time, though the cause is one.
  const key = `${m.what.replace(/₹[\d,]+/g, '₹')}|${m.about}`;
  const g = grouped.get(key);
  if (g) { g.times++; g.rupees += m.rupees; } else grouped.set(key, { ...m });
}
const worst = [...grouped.values()].sort((a, b) => b.rupees - a.rupees);
const rules = (Object.keys(RULES) as (keyof typeof RULES)[]).filter((k) => finance || k !== 'apart').map((k) => ({ k, all: broken.filter((b) => b.rule === k) }));
const missLine = (m: Miss) => `${m.about}: ${m.what}. ${m.times === 1 ? 'Once' : `${m.times} times`}, ${rupees(Math.round(m.rupees))}`;

const width = Math.max(...people.map((p) => p.who.length)) + 2;
const line = (who: string, s: Scores) => who.padEnd(width) + keys.map((k) => shown(s[k]).padStart(10)).join('');
console.log(''.padEnd(width) + keys.map((k) => TITLE[k].padStart(10)).join(''));
for (const p of people) console.log(line(p.who, p.scores));
console.log(line('Everyone', total));
for (const g of groups) if (g.of.length) console.log(`${line(g.name, g.scores)}\n${'  Floor'.padEnd(width)}${keys.map((k) => `${LESS.has(k) ? '≤' : '≥'} ${g.floor[k]}%${g.low.includes(k) ? ' ✗' : ''}`.padStart(10)).join('')}`);
console.log('\n' + coverage);
for (const m of mail) console.log('  ' + m.line);
for (const note of notes) console.log('  ' + note);
console.log('\nMust always hold');
for (const { k, all } of rules) console.log(`  ${all.length ? '✗' : '✓'} ${RULES[k][0]}${all.length ? `: broken ${all.length} times. ${all[0].who}, ${all[0].day}: ${all[0].what}  [${RULES[k][1]}]` : ''}`);
for (const f of mended) console.log(`  Put right, so take it out of known.json: ${f.who}, ${f.what}`);
if (waits.size) console.log(`  ${waits.size} known faults are waiting in known.json`);

const said = people.flatMap((p) => p.lived.said.map((s) => ({ who: p.who, ...s })));
const wrong = said.filter((s) => s.wrong);
const planted = people.reduce((n, p) => n + p.lived.planted, 0);
const unsaid = people.flatMap((p) => p.lived.unsaid.map((what) => ({ who: p.who, what })));
const insights = { found: percent([planted - unsaid.length, planted]), true: percent([said.length - wrong.length, said.length]) };
const lowInsights = only ? [] : (['found', 'true'] as const).filter((k) => insights[k] < floors.insights[k]);
console.log(`\nInsights: ${planted - unsaid.length} of ${planted} planted ones found (${insights.found.toFixed(1)}%, ≥ ${floors.insights.found}%), ${said.length - wrong.length} of ${said.length} sentences true (${insights.true.toFixed(1)}%, ≥ ${floors.insights.true}%)`);
for (const u of unsaid) console.log(`  not found  ${u.who}: ${u.what}`);
for (const s of [...new Map(wrong.map((w) => [w.who + w.id, w])).values()]) console.log(`  not so     ${s.who}: "${s.plain}" In truth ${s.wrong}`);

// Cards that never sent a bill are known only for this month, and each rupee is rounded once a payment.
const held = people.flatMap((p) => p.lived.held.map((h) => ({ who: p.who, ...h, right: Math.abs(h.app - h.real) <= 100 })));
const heldRight = percent([held.filter((h) => h.right).length, held.length]);
console.log(`\nBanks and cards on the last day: ${held.filter((h) => h.right).length} of ${held.length} right (${heldRight.toFixed(1)}%, ≥ ${floors.held}%)`);
for (const h of held.filter((x) => !x.right)) console.log(`  ${h.who}: ${h.account} is ${rupees(h.app)}, really ${rupees(h.real)}`);

console.log('\nWorst ten misses');
for (const p of people) if (p.cash) console.log(`  (${p.who}: ${p.cash})`);
worst.slice(0, 10).forEach((m, i) => console.log(`  ${i + 1}. ${missLine(m)}\n     ${m.message.replaceAll('\n', ' ⏎ ') || '(no message)'}`));

const test = finance ? blind() : undefined;
const past = test ? [...(test.caught < floors.finance.caught ? ['Finance caught'] : []), ...(test.wrong > floors.finance.wrong ? ['Finance wrongly caught'] : [])] : [];
if (test) {
  console.log(`\nBlind test, ${test.all} messages: ${((test.right / test.all) * 100).toFixed(1)}% right. Caught ${test.caught.toFixed(1)}% (floor ${floors.finance.caught}%), wrongly caught ${test.wrong.toFixed(1)}% (at most ${floors.finance.wrong}%)`);
  for (const k of test.kinds) console.log(`  ${k.kind.padEnd(34)}caught ${String(k.caught).padStart(2)} of ${k.of}, wrongly caught ${k.wrongly}`);
  for (const k of test.rest) console.log(`  ${k.what.padEnd(34)}right  ${String(k.right).padStart(2)} of ${k.of}, wrongly caught ${k.wrong}`);
}

const day = (at: number) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const cell = (s: string) => s.replaceAll('|', '\\|').replaceAll('\n', ' ⏎ ');
writeFileSync(new URL('report.md', out), [
  '# A made-up quarter against the app', '', 'Everything here is invented. Written by `npm run sim`.', '',
  `| | ${keys.map((k) => TITLE[k]).join(' | ')} | The app's total for the real one, November and December |`, `|---|${keys.map(() => '---:|').join('')}---|`,
  ...people.map((p) => `| ${p.who} | ${keys.map((k) => `${shown(p.scores[k])}${k === 'left' ? '' : ` (${p.scores[k].join('/')})`}`).join(' | ')} | ${p.months} |`),
  `| **Everyone** | ${keys.map((k) => shown(total[k])).join(' | ')} | |`, ...groups.flatMap((g) => [`| ${g.name} | ${keys.map((k) => shown(g.scores[k])).join(' | ')} | |`, `| Their floor | ${keys.map((k) => `${g.floor[k]}%`).join(' | ')} | |`]), '',
  '## Mailbox', '', coverage, '', ...mail.map((m) => '- ' + m.line), '', ...notes, '',
  '## Must always hold', '',
  ...rules.flatMap(({ k, all }) => [`- ${all.length ? '**Broken**' : 'Holds'}: ${RULES[k][0]}${all.length ? ` (${all.length} times, look in \`${RULES[k][1]}\`)` : ''}`, ...[...new Map(all.map((b) => [b.who, b])).values()].map((b) => `  - ${b.who}, ${b.day}: ${b.what}`)]), '',
  '## Known faults of the app', '', ...[...waits].map((f) => `- ${f.who}: ${RULES[f.rule][0]}. ${f.what}. ${f.why}`), '',
  '## Insights', '', `${planted - unsaid.length} of ${planted} planted ones were found, and ${said.length - wrong.length} of ${said.length} sentences were true. Every sentence is in insights.md.`, '',
  ...unsaid.map((u) => `- Not found, ${u.who}: ${u.what}`), ...wrong.map((s) => `- Not so, ${s.who}, ${day(s.first)}: "${s.plain}" In truth ${s.wrong}`), '',
  '## Banks and cards on the last day', '', '| | Account | The app | Really |', '|---|---|---:|---:|', ...held.map((h) => `| ${h.who} | ${h.account} | ${rupees(h.app)} | ${rupees(h.real)}${h.right ? '' : ' ✗'} |`), '',
  '## Home cards and what they told it', '',
  ...people.map(({ who, cash, lived: { cards, notUnderstood } }) => `- **${who}:** in ${cards.looks} looks, ${Object.entries(cards.shown).map(([k, n]) => `${k} ${n}`).join(', ') || 'no cards'}. Monthly charges announced the day before: ${cards.called} of ${cards.renewals}, and ${cards.renewalsWrong.length} that never came${cards.renewalsWrong.length ? ` (${cards.renewalsWrong.slice(0, 3).join('; ')})` : ''}. "One payment or two?" asked ${cards.same} times, rightly ${cards.sameRight}.${notUnderstood.length ? ` Not understood: ${notUnderstood.slice(0, 5).join('; ')}.` : ''}${cash ? ` **${cash}.**` : ''}`), '',
  '## Still unsorted', '', ...people.map((p) => `- **${p.who}:** ${p.left.slice(0, 8).join(', ') || 'nothing'}`), '',
  '## Misses, by the money in them', '', '| What | Message |', '|---|---|', ...worst.slice(0, 60).map((m) => `| ${cell(missLine(m))} | ${cell(m.message)} |`), '',
].join('\n'));
writeFileSync(new URL('insights.md', out), ['# Every sentence an insight said', '', ...people.flatMap((p) => [`## ${p.who}`, '', '| First | Last | It is so | In English | As they saw it |', '|---|---|---|---|---|', ...p.lived.said.map((s) => `| ${day(s.first)} | ${day(s.last)} | ${s.wrong ? `No, ${s.wrong}` : 'Yes'} | ${cell(s.plain)} | ${cell(s.words)} |`), ''])].join('\n'));
if (test) writeFileSync(new URL('blind.md', out), ['# Blind test: what was missed', '', 'Not for whoever writes the rules, or the test stops being blind.', '', '| It is | Name | The app says | Message |', '|---|---|---|---|', ...test.misses, ''].join('\n'));
console.log(`\n${people.reduce((n, p) => n + p.messages, 0)} messages, ${people.reduce((n, p) => n + p.payments, 0)} payments, ${((performance.now() - started) / 1000).toFixed(1)} s. The whole report is in sim/out/report.md`);
const bad = mail.some((m) => m.failed) || broken.length > 0 || low.length > 0 || past.length > 0 || lowInsights.length > 0 || (!only && heldRight < floors.held);
if (bad) console.log(`FAILED: ${[...mail.filter((m) => m.failed).map((m) => m.line), ...rules.filter((r) => r.all.length).map((r) => RULES[r.k][0]), ...[...low.map((k) => TITLE[k]), ...past, ...lowInsights.map((k) => `Insights ${k}`), ...(!only && heldRight < floors.held ? ['Banks and cards'] : [])].map((k) => `${k} is past its floor`)].join('. ')}`);
process.exit(bad ? 1 : 0);
