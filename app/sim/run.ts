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
type Floors = Record<keyof Scores, number> & { mail: Record<keyof MailScores, number>; finance: { inEveryRun: boolean; caught: number; wrong: number } };
const floors = JSON.parse(readFileSync(new URL('floors.json', import.meta.url), 'utf8')) as Floors;
/** `npm run sim -- student` runs only the people with that word in their name, and `-- finance` the blind test and the two people it is about. */
const only = process.argv[2]?.toLowerCase() ?? '';
const finance = only === 'finance' || (!only && floors.finance.inEveryRun);
const waiting = everyone(finance).map((p, i) => ({ i, who: p.who })).filter((x) => (only === 'finance' ? /salaried|freelancer/i.test(x.who) : x.who.toLowerCase().includes(only))).map((x) => x.i);
if (!waiting.length) throw Error(`Nobody here is called "${only}"`);
const results: Result[] = [];
const AT_ONCE = 4;
/** Each has a thread of their own, because the clock they live by is the whole thread's. */
const next = async (): Promise<void> => {
  const i = waiting.shift();
  if (i === undefined) return;
  results[i] = await new Promise<Result>((done, fail) => { new Worker(new URL('one.ts', import.meta.url), { workerData: { i, finance } satisfies Job }).once('message', done).once('error', fail); });
  return next();
};
await Promise.all(Array.from({ length: AT_ONCE }, next));
const people = results.filter(Boolean);
const broken: Broken[] = people.flatMap((p) => p.broken);

const keys = Object.keys(TITLE) as (keyof Scores)[];
const total = Object.fromEntries(keys.map((k) => [k, people.reduce<Part>((n, p) => [n[0] + p.scores[k][0], n[1] + p.scores[k][1]], [0, 0])])) as Scores;
// The floors are for everyone together.
const low = only ? [] : keys.filter((k) => (LESS.has(k) ? percent(total[k]) > floors[k] : percent(total[k]) < floors[k]));

const mailSum = (key: 'letters' | 'both' | 'only' | 'payments') => people.reduce((n, p) => n + p.mail[key], 0);
const coverage = `${mailSum('letters')} emails, ${mailSum('payments')} payments (${mailSum('both')} told by both, ${mailSum('only')} email only), ${people[0].mail.ways} orders each`;
const mail = (Object.keys(mailTitle) as (keyof MailScores)[]).map((k) => {
  const total = people.map((p) => p.mail.scores[k]).reduce<Part>((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
  const less = k === 'twice' || k === 'joined';
  const floor = floors.mail[k];
  const failed = !only && (!total[1] || (less ? percent(total) > floor : percent(total) < floor));
  return { failed, line: `${mailTitle[k]}  ${total[1] ? shown(total) : '—'} (${total.join('/')}, ${less ? '≤' : '≥'} ${floor}%)${failed ? ' ✗' : ''}` };
});
const notes = people.flatMap((p) => p.mail.notes);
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
console.log('Floor'.padEnd(width) + keys.map((k) => `${LESS.has(k) ? '≤' : '≥'} ${floors[k]}%${low.includes(k) ? ' ✗' : ''}`.padStart(10)).join(''));
console.log('\n' + coverage);
for (const m of mail) console.log('  ' + m.line);
for (const note of notes) console.log('  ' + note);
console.log('\nMust always hold');
for (const { k, all } of rules) console.log(`  ${all.length ? '✗' : '✓'} ${RULES[k][0]}${all.length ? `: broken ${all.length} times. ${all[0].who}, ${all[0].day}: ${all[0].what}  [${RULES[k][1]}]` : ''}`);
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

const out = new URL('out/', import.meta.url);
mkdirSync(out, { recursive: true });
const cell = (s: string) => s.replaceAll('|', '\\|').replaceAll('\n', ' ⏎ ');
writeFileSync(new URL('report.md', out), [
  '# A made-up quarter against the app', '', 'Everything here is invented. Written by `npm run sim`.', '',
  `| | ${keys.map((k) => TITLE[k]).join(' | ')} | The app's total for the real one, November and December |`, `|---|${keys.map(() => '---:|').join('')}---|`,
  ...people.map((p) => `| ${p.who} | ${keys.map((k) => `${shown(p.scores[k])}${k === 'left' ? '' : ` (${p.scores[k].join('/')})`}`).join(' | ')} | ${p.months} |`),
  `| **Everyone** | ${keys.map((k) => shown(total[k])).join(' | ')} | |`, `| Floor | ${keys.map((k) => `${floors[k]}%`).join(' | ')} | |`, '',
  '## Mailbox', '', coverage, '', ...mail.map((m) => '- ' + m.line), '', ...notes, '',
  '## Must always hold', '',
  ...rules.flatMap(({ k, all }) => [`- ${all.length ? '**Broken**' : 'Holds'}: ${RULES[k][0]}${all.length ? ` (${all.length} times, look in \`${RULES[k][1]}\`)` : ''}`, ...[...new Map(all.map((b) => [b.who, b])).values()].map((b) => `  - ${b.who}, ${b.day}: ${b.what}`)]), '',
  '## Home cards and what they told it', '',
  ...people.map(({ who, cash, lived: { cards, notUnderstood } }) => `- **${who}:** in ${cards.looks} looks, ${Object.entries(cards.shown).map(([k, n]) => `${k} ${n}`).join(', ') || 'no cards'}. Monthly charges announced the day before: ${cards.called} of ${cards.renewals}, and ${cards.renewalsWrong.length} that never came${cards.renewalsWrong.length ? ` (${cards.renewalsWrong.slice(0, 3).join('; ')})` : ''}. "One payment or two?" asked ${cards.same} times, rightly ${cards.sameRight}.${notUnderstood.length ? ` Not understood: ${notUnderstood.slice(0, 5).join('; ')}.` : ''}${cash ? ` **${cash}.**` : ''}`), '',
  '## Still unsorted', '', ...people.map((p) => `- **${p.who}:** ${p.left.slice(0, 8).join(', ') || 'nothing'}`), '',
  '## Misses, by the money in them', '', '| What | Message |', '|---|---|', ...worst.slice(0, 60).map((m) => `| ${cell(missLine(m))} | ${cell(m.message)} |`), '',
].join('\n'));
if (test) writeFileSync(new URL('blind.md', out), ['# Blind test: what was missed', '', 'Not for whoever writes the rules, or the test stops being blind.', '', '| It is | Name | The app says | Message |', '|---|---|---|---|', ...test.misses, ''].join('\n'));
console.log(`\n${people.reduce((n, p) => n + p.messages, 0)} messages, ${people.reduce((n, p) => n + p.payments, 0)} payments, ${((performance.now() - started) / 1000).toFixed(1)} s. The whole report is in sim/out/report.md`);
const bad = mail.some((m) => m.failed) || broken.length > 0 || low.length > 0 || past.length > 0;
if (bad) console.log(`FAILED: ${[...mail.filter((m) => m.failed).map((m) => m.line), ...rules.filter((r) => r.all.length).map((r) => RULES[r.k][0]), ...[...low.map((k) => TITLE[k]), ...past].map((k) => `${k} is past its floor`)].join('. ')}`);
process.exit(bad ? 1 : 0);
