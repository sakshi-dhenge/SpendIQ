import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newNames } from '../../names.ts';
import { resultOut, searchOut } from '../../outbound.ts';
import type { ToolCtx } from '../context.ts';
import { ASKED, read, type Asked } from './asked.ts';
import { LATER } from './askedLater.ts';
import { askFor, knownFor } from './ask.ts';
import { IDEAS } from './ideas.ts';
import { MOST_TEXT, pick, toldOf } from './pick.ts';
import { dueBy, REFS } from './refs.ts';
import { known, knownFirst, NOTHING } from './tool.ts';

const DAY = '2026-12-30';
const DATE = /^20\d\d-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/;
const sentences = (s: string) => s.split(/(?<=[.?!])\s/).length;

test('every entry is whole, short, and from a page of the one who makes the rule', () => {
  assert.equal(new Set(REFS.map((r) => r.id)).size, REFS.length);
  assert.ok(REFS.length >= 60 && REFS.length <= 90, `${REFS.length}`);
  for (const r of REFS) {
    assert.ok(r.fact.length <= 260 && sentences(r.fact) <= 3, `${r.id}: fact ${r.fact.length}`);
    assert.ok(r.when.length <= 80 && r.step.length <= 130 && r.careful.length <= 130, `${r.id}: ${r.when.length} ${r.step.length} ${r.careful.length}`);
    for (const x of [r.fact, r.when, r.step, r.careful, r.search]) assert.ok(x.trim() && x === x.trim(), r.id);
    assert.equal(new URL(r.source.url).protocol, 'https:');
    assert.match(new URL(r.source.url).hostname, /(?:\.gov\.in|\.org\.in|kotak\.com|sbicard\.com|crifhighmark\.com|irctc\.co\.in)$/, r.id);
    assert.match(r.read, DATE);
    assert.ok(r.until === 'never' || (DATE.test(r.until) && r.until > r.read), r.id);
    // A rate or a price is never told from here.
    assert.doesNotMatch(r.fact, /\b(?:rate is|currently)\b/i, r.id);
    assert.ok(r.asks.length && r.asks.every((a) => a.replace('?', '').split(' ').every((x) => x === '~short' || IDEAS.has(x))), r.id);
  }
});

test('nothing here tells anybody to buy a named thing', () => {
  for (const r of REFS) assert.doesNotMatch(`${r.fact} ${r.step}`, /\b(?:buy|invest in|choose|switch to) (?:the )?(?:HDFC|SBI|ICICI|Axis|Kotak|LIC|Nifty|Zerodha|Groww|Bitcoin)\b/i, r.id);
});

const right = ({ said, must, may }: Asked) => {
  const got = pick(said, DAY).refs.map((r) => r.id);
  return must.every((x) => got.includes(x)) && got.every((x) => must.includes(x) || may.includes(x));
};
const score = (all: Asked[]) => all.filter(right).length / all.length;

test('the picker finds the entry in a question, and nothing in a question about their own month', (t) => {
  const all = read(ASKED);
  const ids = new Set(REFS.map((r) => r.id));
  assert.ok(all.length >= 120 && all.filter((q) => !q.must.length).length >= 40);
  for (const q of all) assert.ok([...q.must, ...q.may].every((x) => ids.has(x)), q.said);
  const [tuned, held] = [all.filter((_, i) => i % 3 !== 2), all.filter((_, i) => i % 3 === 2)];
  t.diagnostic(`tuned ${(100 * score(tuned)).toFixed(0)}%, held out ${(100 * score(held)).toFixed(0)}%`);
  assert.ok(score(tuned) >= 0.97, all.filter((q) => !right(q)).map((q) => q.said).join('\n'));
  assert.ok(score(held) >= 0.85);
  for (const q of all.filter((x) => !x.must.length)) assert.deepEqual(pick(q.said, DAY).refs.map((r) => r.id).filter((x) => !q.may.includes(x)), [], q.said);
});

test('new words, new things and matters that aren’t about money rules are still handled', (t) => {
  const all = read(LATER);
  const failed = all.filter(({ said, must, may }) => {
    const k = knownFor(said, { today: DAY });
    const got = k?.refs.map((r) => r.id) ?? [];
    const [want, web, own] = [must.filter((x) => !x.startsWith('@')), must.includes('@web'), must.includes('@own')];
    return !want.every((x) => got.includes(x)) || got.some((x) => !want.includes(x) && !may.includes(x)) || (web && !k?.ask) || (own && !!k?.ask);
  });
  t.diagnostic(`${all.length - failed.length} of ${all.length}`);
  assert.ok(all.filter((q) => /^@/.test(q.must[0])).length >= 40);
  assert.ok(failed.length <= all.length * 0.08, failed.map((q) => q.said).join('\n'));
  assert.deepEqual(failed.filter((q) => q.must[0] === '@own').map((q) => q.said), []);
});

test('what the model reads stays under its length, and a pick takes no time', () => {
  const longest = [...REFS].sort((a, b) => b.fact.length + b.step.length + b.careful.length - a.fact.length - a.step.length - a.careful.length).slice(0, 3);
  assert.ok(toldOf(longest).length <= MOST_TEXT);
  for (const { said } of read(ASKED)) assert.ok((knownFor(said, { today: DAY })?.text.length ?? 0) <= MOST_TEXT, said);
  const all = read(ASKED);
  const at = performance.now();
  for (const { said } of all) knownFor(said, { today: DAY });
  assert.ok((performance.now() - at) / all.length < 5);
});

test('an entry past its day is never told, and becomes a search', () => {
  const on = (day: string) => { const p = pick('PPF kya hai', day); return { p, ask: askFor('PPF kya hai', p, { today: day }) }; };
  assert.deepEqual(on('2027-03-31').p.refs.map((r) => r.id), ['save-ppf']);
  const { p, ask } = on('2027-04-01');
  assert.deepEqual([p.refs.length, p.old.map((r) => r.id), ask?.why], [0, ['save-ppf'], 'old']);
  assert.match(ask!.query, /^PPF rules .*2027$/);
  const text = knownFor('PPF kya hai', { today: '2027-04-01' })!.text;
  assert.doesNotMatch(text, /1\.5 lakh/);
  assert.match(text, /couldn't check today's/);
});

test('money being short makes "how do I manage" a question about the gap', () => {
  assert.deepEqual(pick('how do I manage now', DAY).refs, []);
  assert.deepEqual(pick('how do I manage now', DAY, { short: true }).refs.map((r) => r.id), ['month-gap']);
});

test('today’s figure, a thing with a name and an unprepared rule go to the web', () => {
  const why = (q: string) => knownFor(q, { today: DAY })?.ask;
  for (const [q, is, has] of [
    ['aaj FD ka rate kya hai', 'now', /fixed deposit rate today India/], ['SBI FD rate today', 'now', /^SBI fixed deposit rate/], ['petrol price today', 'now', /^petrol price/], ['gold ka bhav aaj', 'now', /^gold price/],
    ['Lakhpati Didi yojana kya hai', 'named', /^Lakhpati Didi yojana/], ['is QuickRin loan app safe', 'named', /^QuickRin app/], ['gratuity kab milti hai', 'rule', /^gratuity rules/],
  ] as const) { const ask = why(q); assert.equal(ask?.why, is, q); assert.match(ask!.query, has, q); }
  for (const q of ['how do I stop impulse buying', 'credit card minimum due', 'hello', 'mera card ka bill kitna hai', 'how much did I spend today', 'Rahul ko loan du kya']) assert.equal(why(q), undefined, q);
});

test('what came out after this was written is still handled', () => {
  const on = (q: string) => { const k = knownFor(q, { today: DAY }); return [k?.refs.map((r) => r.id).join() ?? '', k?.ask?.query ?? '', k?.ask?.where ?? '']; };
  const [scheme, scam, app, rule] = ['Yuva Udaan yojana kya hai', 'naya scam jisme UPI PIN maangte hai', 'is Zentro Pay app safe', 'RBI ka naya niyam credit card late fee pe'].map(on);
  assert.deepEqual([scheme[0], scheme[2]], ['', 'myscheme.gov.in']);
  assert.match(scheme[1], /^Yuva Udaan yojana/);
  assert.equal(scam[0], 'fraud-secrets');
  assert.match(scam[1], /fraud warning/);
  assert.match(app[1], /^Zentro Pay app/);
  assert.equal(app[0], '');
  assert.equal(rule[0], 'card-late');
  assert.match(rule[1], /late payment charges.* latest 2026$/);
});

test('a search holds no amount, person, shop or account of theirs', () => {
  const hidden = (w: string) => ['zoravia', 'quickmart'].includes(w);
  for (const q of [
    'my HDFC account 50100234567 FD rate today', 'Priya Sharma ka naya loan app safe hai kya', 'I pay 4500 to Zoravia, is Zoravia card good', 'mera 82000 salary pe kitna tax lagta hai', 'quickmart membership worth it',
    'Amit bhai ki scheme kaisi hai', 'call 9876543210 about new RBI rule', 'mail me at a.b@example.com the latest PPF rate', 'my SBI home loan of 25 lakh rate today',
  ]) {
    const query = knownFor(q, { today: DAY, hidden })?.ask?.query ?? '';
    assert.doesNotMatch(query, /priya|sharma|amit|zoravia|quickmart|hdfc|sbi|example|@|\d{3}(?!\d)(?<!20\d\d)|4500|82000|25 lakh/i, `${q} → ${query}`);
    assert.doesNotMatch(query.replace(/\b20\d\d\b/g, ''), /\d/, query);
  }
});

test('it all passes the door to our server as it is', () => {
  for (const r of REFS) { const text = toldOf([r]); assert.equal(resultOut(text, [], newNames()), text, r.id); }
  for (const { said } of [...read(ASKED), ...read(LATER)]) {
    const query = knownFor(said, { today: DAY })?.ask?.query;
    if (query) assert.equal(searchOut(query, 'en-IN', said, [])?.query, query, `${said} → ${query}`);
  }
});

test('what the picker missed the model can ask for, and finding nothing leaves it free', async () => {
  const ctx = { l: { spends: [] }, now: new Date(`${DAY}T12:00:00`) } as unknown as ToolCtx;
  const asked = async (about: string) => (await known.run({ about } as never, ctx)).text;
  assert.match(await asked('credit card minimum due interest'), /^card-minimum \(RBI/);
  assert.match(await asked('fake KYC message asking to click a link'), /fraud-/);
  assert.equal(await asked('how to talk to my family about money'), NOTHING);
  assert.equal(knownFirst('mera naam Rohan hai', ctx), undefined);
  const first = knownFirst('Rohan bola card ka minimum due bhar do, theek hai kya', ctx)!;
  assert.deepEqual(first.args, { about: 'card minimum' });
  assert.doesNotMatch(first.made.text, /Rohan/i);
});

test('entries that need to be looked at again are listed, and none is left for long', (t) => {
  const today = new Date().toISOString().slice(0, 10);
  const before = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
  for (const r of dueBy(before(30))) t.diagnostic(`${r.until < today ? 'OUT OF DATE' : 'soon'}: ${r.id}, ${r.until}, ${r.source.url}`);
  // The app is safe meanwhile, because an old entry isn't told. After two months this test fails, so that it is somebody's work.
  assert.deepEqual(dueBy(before(-60)).map((r) => r.id), [], 'Renew these: docs/KNOWN.md');
});
