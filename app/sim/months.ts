import { rupees } from '../src/core/format.ts';
import { keptApart, placeFor } from '../src/core/merchants.ts';
import { categoryState, countable, dayKey, inMonth, type Payment } from '../src/core/money.ts';
import { paidOf } from '../src/core/share.ts';
import type { First } from '../src/core/langs.ts';
import type { Spend } from '../src/core/types.ts';
import { splitOf } from '../src/core/where.ts';
import { DAYS, FIRST, type Act, type Moved, type Paid, type Person } from './life.ts';
import { match } from './match.ts';
import { Phone, setClock, shopSpelled } from './phone.ts';
import { heldBy, Listener, unsaid, type Held, type Said } from './said.ts';
import { shops, squash } from './shops.ts';

/** What must always hold, and where in the app to look when it doesn't. */
export const RULES = {
  total: ['Days, Calendar, "Where it went" and Ask give one total', 'core/ask.ts, core/where.ts'],
  budget: ['Each budget is the same on every page', 'core/ask.ts, core/where.ts, core/money.ts'],
  brand: ['A shop has the same total in Ask and in "Where it went"', 'core/ask.ts, core/where.ts, services/route.ts'],
  asked: ['"How much did I spend this month?" is understood', 'services/route.ts'],
  lost: ['Reading again loses no payment', 'core/messageImport.ts'],
  twice: ['Reading again adds nothing', 'core/messageImport.ts, core/money.ts'],
  once: ['A payment keeps all its sources together and counts once', 'core/money.ts'],
  detail: ['The amount, item, reference and every balance we can infer are right', 'core/messageImport.ts, core/accounts.ts'],
  separate: ['Each row belongs to exactly one payment', 'core/money.ts, core/bankMessages.ts'],
  mailOrder: ['The same ledger, bank balances and card dues in every order', 'core/money.ts, core/messageImport.ts, core/accounts.ts'],
  paths: ['Read daily or all at once, the payments are the same', 'core/messageImport.ts'],
  choice: ['What the person chose stays', 'state/places.ts, core/learned.ts'],
  limits: ['No budget changes by itself', 'state/store.ts'],
  names: ['Only shop names go to the places step', 'core/learned.ts, services/types.ts'],
  apart: ['Investments, loans and insurance are kept apart, and never in "Spent", a day or Ask', 'core/where.ts, core/money.ts, core/bankMessages.ts'],
  monthly: ['Each full month adds up to what was really spent in it', 'core/bankMessages.ts, core/messageImport.ts, core/money.ts'],
  works: ['Nothing throws, and no read fails', 'guard/messages.ts'],
} as const;
export type Broken = { rule: keyof typeof RULES; who: string; day: string; what: string };
export type Cards = { looks: number; shown: Record<string, number>; renewalsWrong: string[]; renewals: number; called: number; same: number; sameRight: number };
export type Lived = { person: Person; /** What the app had saved on the last evening, by its own keys. */ disk: Map<string, string>; rows: Payment[]; categories: ReturnType<Phone['app']['useStore']['getState']>['categories']; seen: Paid[]; moves: Map<string, string>; notUnderstood: string[]; cards: Cards; sent: string[]; said: Said[]; unsaid: string[]; months: Month[]; held: Held[] };
/** A whole month of the 90 days: what the app adds up, and what it was. */
export type Month = { month: string; app: number; real: number };

const at = (day: number, hour: number, minute = 0) => { const d = new Date(`${FIRST}T00:00:00`); return +new Date(d.getFullYear(), d.getMonth(), d.getDate() + day, hour, minute); };
export const END = at(DAYS - 1, 22, 45);
const sum = (xs: { amount: number }[]) => xs.reduce((n, x) => n + x.amount, 0);
const ABOUT: Record<First, (shop: string) => string> = { 'en-IN': (x) => `How much did I spend on ${x} this month?`, 'hi-IN': (x) => `${x} पर इस महीने कितना खर्च हुआ?`, 'mr-IN': (x) => `${x} वर या महिन्यात किती खर्च झाला?` };
const QUESTION: Record<First, string> = { 'en-IN': 'How much did I spend this month?', 'hi-IN': 'इस महीने कितना खर्च हुआ?', 'mr-IN': 'या महिन्यात किती खर्च झाला?' };

const near = (x: Payment, m: Moved) => paidOf(x) === Math.round(m.amount) && Math.abs(m.at - Date.parse(x.at)) < 36 * 3_600_000;
/** Whether "Spent", the days and the budgets count a row. */
export const counted = (x: Payment) => countable([x], new Date(x.at)).length > 0;

export async function live(person: Person, way: 'once' | 'daily' | 'lived', broken: Broken[]): Promise<Lived> {
  const phone = new Phone(person.inbox);
  let day = '';
  const says = (rule: Broken['rule'], what: string) => { broken.push({ rule, who: person.who, day, what }); };
  const warn = console.warn;
  console.warn = (...a) => says('works', a.join(' '));
  const now = (t: number) => { setClock(t); day = `${dayKey(new Date(t))} (${way})`; };
  const s = () => phone.app.useStore.getState();
  const moves = new Map<string, string>();
  const notUnderstood: string[] = [];
  /** Checks for every choice made so far. Each says what is wrong, or nothing. */
  const holds: (() => string | undefined)[] = [];
  const limits = new Map<string, number>();
  const listener = new Listener(person.lang);
  const cards: Cards = { looks: 0, shown: {}, renewalsWrong: [], renewals: 0, called: 0, same: 0, sameRight: 0 };
  /** Each once, however many days it is seen. */
  const mixed = new Set<string>();
  const calledFor = new Set<Paid | Moved>();
  const known = (t: number) => person.paid.filter((p) => p.at <= t && (p.seen === 'message' || (p.seen === 'told' && way === 'lived') || (p.seen === 'lite' && way === 'lived' && person.acts.some((a) => a.do === 'lite' && a.at <= t && a.from <= p.at && p.at <= a.to))));
  const rowOf = (p: Paid) => match(known(Date.now()), s().spends).pairs.find((x) => x.of === p)?.row;

  /** Any read may take away only what never was a payment. */
  const reading = async (what: () => Promise<void>) => {
    const before = s().spends;
    await what();
    const after = new Set(s().spends.map((x) => x.id));
    const gone = before.filter((x) => !after.has(x.id));
    if (gone.length) for (const { of, row } of match(known(Date.now()), before).pairs) if (gone.includes(row) && !match([of], s().spends).pairs.length) says('lost', `${row.merchant} ${rupees(paidOf(row))} was there before the read and is gone after it`);
  };

  const answerSame = () => {
    for (let pair = phone.app.samePayment(s()); pair; pair = phone.app.samePayment(s())) {
      const [a, b] = pair;
      const close = (t: number) => Math.abs(t - Date.parse(b.at)) < 3 * 3_600_000;
      const rows = s().spends.filter((x) => paidOf(x) === paidOf(b) && close(Date.parse(x.at))).length;
      const real = known(Date.now() + 3_600_000).filter((p) => Math.round(p.paid) === paidOf(b) && close(p.at)).length;
      cards.same++;
      if (rows > real) cards.sameRight++;
      s().resolvePayment(a.id, b.id, rows > real);
    }
  };

  const look = () => {
    const t = new Date();
    const { spends, categories, profile } = s();
    // As on the pages: calendar.tsx adds up its days and its "Spent", where.tsx its parts, and ask.tsx answers a typed question.
    const paid = countable(spends, t).filter((x) => x.source !== 'plan');
    const calendar = sum(paid);
    const days = Array.from({ length: 31 }, (_, i) => sum(paid.filter((x) => new Date(x.at).getDate() === i + 1))).reduce((a, b) => a + b, 0);
    const split = splitOf(spends, categories, t);
    const standing = person.moved.filter((m) => m.apart);
    if (standing.some((m) => paid.some((x) => near(x, m)))) {
      const real = new Set(match(known(Date.now()), spends).pairs.map((x) => x.row));
      for (const m of standing) { const x = paid.find((y) => near(y, m) && !real.has(y)); if (x) mixed.add(`${m.apart} ${rupees(m.amount)} to ${x.merchant} is in "Spent" (Calendar ${rupees(calendar)}, Ask ${phone.app.answer({ kind: 'spent', period: 'this_month' }, s(), t, profile.lang).headline})`); }
    }
    const where = split.reduce((n, r) => n + r.total, 0);
    const understood = (said: string) => phone.app.settle(phone.app.routesOffline(said, categories, t)[0], said, undefined, t, categories);
    const route = understood(QUESTION[person.lang]);
    if (route.kind !== 'spent' || route.categoryId || route.period !== 'this_month') says('asked', `${QUESTION[person.lang]} was taken for ${JSON.stringify(route)}`);
    const asks = (r: Parameters<typeof phone.app.answer>[0]) => phone.app.answer(r, s(), t, profile.lang).headline;
    const ask = asks({ kind: 'spent', period: 'this_month' });
    if (days !== calendar || where !== calendar || ask !== rupees(calendar)) says('total', `days ${rupees(days)}, Calendar ${rupees(calendar)}, Where ${rupees(where)}, Ask ${ask}`);
    for (const c of categories) {
      const [page, home, said] = [split.find((r) => r.id === c.id)?.total ?? 0, categoryState(c, spends, t).spent, asks({ kind: 'spent', period: 'this_month', categoryId: c.id })];
      if (page !== home || said !== rupees(page)) says('budget', `${c.id}: Where ${rupees(page)}, budget ${rupees(home)}, Ask ${said}`);
    }
    const [top] = split.flatMap((r) => r.places).filter((x) => shops.has(x.name)).sort((x, y) => y.total - x.total);
    if (top) {
      const [said, all] = [ABOUT[person.lang](top.name), split.flatMap((r) => r.places).filter((x) => x.name === top.name).reduce((n, x) => n + x.total, 0)];
      const about = understood(said);
      const got = about.kind === 'shop' ? 'a search in shops' : asks(about);
      if (got !== rupees(all)) says('brand', `"${said}" is answered with ${got}, Where has ${rupees(all)}`);
    }
    for (const c of categories) if (limits.get(c.id) !== c.limit) { says('limits', `${c.id} went from ${limits.get(c.id)} to ${c.limit}`); limits.set(c.id, c.limit); }
    for (const h of [...holds]) { const wrong = h(); if (wrong) { says('choice', wrong); holds.splice(holds.indexOf(h), 1); } }

    if (way === 'lived') listener.hear(phone.app.insightsOf(phone.app.world(), t), { person, t: +t, known: known(+t), moves, categories });
    const { lead, also } = phone.app.homeCards(phone.app.world(), t);
    for (const card of [...(lead ? [lead] : []), ...also]) {
      cards.shown[card.kind] = (cards.shown[card.kind] ?? 0) + 1;
      if (/undefined|NaN|null/.test(`${card.title} ${card.body} ${card.why}`)) says('works', `a card says "${card.title}"`);
    }
    cards.looks++;
    for (const u of phone.app.leavingTomorrow(phone.app.world(), t)) {
      const real = [...person.paid, ...person.moved].find((p) => Math.round('paid' in p ? p.paid : p.amount) === u.amount && p.at > +t && p.at - +t < 4 * 86_400_000);
      if (real) calledFor.add(real); else cards.renewalsWrong.push(`${u.merchant} ${rupees(u.amount)} on ${dayKey(u.on)}`);
    }
  };

  const act = (a: Act) => {
    const store = s();
    if (a.do === 'tell') {
      const [route] = phone.app.routesOffline(a.said, store.categories);
      if (route.kind !== 'log' || route.amount !== Math.round(a.of.paid)) return void notUnderstood.push(`"${a.said}" was taken for ${JSON.stringify(route)}`);
      store.importSpends([phone.app.paidRow(route, `said-${Date.now().toString(36)}`, 'voice', store.categories, new Date(), person.lang)]);
    } else if (a.do === 'buy') store.buy({ item: a.item, amount: Math.round(a.of.paid), categoryId: a.of.budget, heard: '' });
    else if (a.do === 'share' || a.do === 'one') {
      const row = rowOf(a.of);
      if (!row) return;
      if (a.do === 'share') store.share(row.id, a.people);
      else { store.recategorise(row.id, a.to); a.of.budget = a.to; }
      const wanted = { ...s().spends.find((x) => x.id === row.id)! };
      holds.push(() => {
        const x = s().spends.find((y) => y.id === row.id);
        return !x ? `${row.merchant} ${rupees(paidOf(row))}, which they had changed, is gone`
          : x.categoryId !== wanted.categoryId || x.shared?.people !== wanted.shared?.people ? `${row.merchant}: they chose ${wanted.categoryId} for ${wanted.shared?.people ?? 1}, now ${x.categoryId} for ${x.shared?.people ?? 1}` : undefined;
      });
    } else if (a.do === 'move') {
      // As where.tsx does it, for every spelling this place has in the month.
      const names = new Set(splitOf(store.spends, store.categories, new Date()).flatMap((r) => r.places).filter((p) => p.from.some((f) => shopSpelled(f)?.name === a.place)).flatMap((p) => p.from));
      if (!names.size) return;
      names.forEach((m) => phone.app.usePlaces.getState().teach(m, { categoryId: a.to }));
      moves.set(a.place, a.to);
      holds.push(() => { const x = s().spends.find((y) => names.has(y.merchant) && y.categoryId !== a.to); return x && `${x.merchant}: they chose ${a.to}, now ${x.categoryId}`; });
    } else if (a.do === 'resize') { store.resize(a.budget, a.by); limits.set(a.budget, limits.get(a.budget)! + a.by); }
    else if (a.do === 'goal') store.setGoal({ name: a.name, target: a.target, planDays: a.days, startedOn: dayKey(new Date()) });
    else {
      const rows = person.paid.filter((p) => p.at >= a.from && p.at <= a.to && (a.do === 'lite' ? p.seen === 'lite' : ['upi', 'debit', 'auto'].includes(p.by))).map((p): Spend => {
        const d = new Date(p.at);
        return { id: '', at: a.do === 'lite' ? `${dayKey(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:00` : `${dayKey(d)}T12:00:00`, merchant: shops.get(p.place)?.upi[0] ?? p.place, amount: Math.round(p.paid), categoryId: p.budget, source: a.do === 'lite' ? 'upi_lite' : 'statement', ...(p.ref && a.do === 'statement' && { ref: p.ref }) };
      });
      store.importSpends(rows);
      // The same file again, as people do.
      const after = s().spends;
      s().importSpends(rows);
      if (s().spends.length !== after.length) says('twice', `the same ${a.do === 'lite' ? 'screenshot' : 'statement'} again added ${s().spends.length - after.length} payments`);
    }
  };

  const visit = async () => {
    await reading(() => phone.open());
    answerSame();
    const before = s().spends;
    await phone.open();
    if (s().spends.length !== before.length || sum(s().spends) !== sum(before)) says('twice', `a second read changed ${before.length} payments, ${rupees(sum(before))}, to ${s().spends.length}, ${rupees(sum(s().spends))}`);
    look();
  };

  // The first run. They say yes to reading messages at once, or refuse and change their mind three days later.
  const joined = way === 'once' ? at(DAYS - 1, 22, 0) : at(person.joined, 10);
  const refused = way === 'daily';
  now(joined);
  await phone.start();
  s().setProfile({ lang: person.lang });
  phone.allowed = !refused;
  const seen = refused ? undefined : await phone.app.firstLook(phone.read);
  phone.app.saveFirstRun({ chose: (seen?.noticed ?? []).map(({ events: _, outOf: __, sure: ___, ...told }) => told as never), said: person.pay && !seen?.noticed.some((n) => n.key === 'pay') ? [{ key: 'pay', value: person.pay }] : [], spends: seen?.spends ?? [], wrong: [], readMessages: !refused });
  await phone.idle();
  for (const c of s().categories) limits.set(c.id, c.limit);

  const acts = way === 'lived' ? [...person.acts] : [];
  const until = async (t: number) => { while (acts.length && acts[0].at <= t) { const a = acts.shift()!; now(a.at); await phone.ring(); act(a); await phone.idle(); answerSame(); } now(t); };
  if (way === 'once') { now(END); await visit(); }
  else for (let d = person.joined; d < DAYS; d++) {
    const n = d - person.joined;
    if (refused && n === 3) { phone.allowed = true; s().setReadMessages(true); }
    if (!refused && n === 20) phone.allowed = false;
    if (!refused && n === 23) phone.allowed = true;
    if (d > person.joined) {
      await until(at(d, 9, 20));
      // Bad days for a phone.
      if (n === 9 || n === 31) await reading(() => phone.killed('inbox'));
      if (n === 12 || n === 33) await reading(() => phone.killed('writing'));
      if (n === 15 || n === 36) await reading(() => phone.killed('places'));
      if (n === 25) await reading(() => phone.update());
      await visit();
      // Some days the app stays open, and each message is read as it comes. The phone may call twice for one.
      if (n % 4 === 1) for (const m of person.inbox.filter((x) => x.at > at(d, 9, 20) && x.at < at(d, 21, 40))) { await until(m.at); await reading(() => phone.ring(2)); answerSame(); }
    }
    await until(d === DAYS - 1 ? END : at(d, 21, 45));
    await visit();
  }

  if (person.moved.some((m) => m.apart)) {
    const { pairs, extra } = match(known(Date.now()), s().spends);
    for (const m of person.moved.filter((x) => x.apart && x.at < END)) {
      const x = extra.find((y) => near(y, m));
      const kind: string | undefined = x && placeFor(x)?.kind;
      if (!x) mixed.add(`${m.apart} ${rupees(m.amount)} is nowhere`);
      else if (kind !== m.apart) mixed.add(`${m.apart} ${rupees(m.amount)} to ${x.merchant} is shown as ${kind ?? 'unsorted'}`);
    }
    // A plan or a bill may stand apart too. Something they chose to buy may not, unless all of it came back.
    for (const { of, row } of pairs) if (of.part !== 'bills' && row.amount > 0 && !counted(row)) mixed.add(`${row.merchant} ${rupees(paidOf(row))} was spent, and "Spent" leaves it out`);
    mixed.forEach((x) => says('apart', x));
  }
  for (const name of new Set(phone.sent)) if (!shopSpelled(name)) says('names', `"${name}" was sent${person.people.some((p) => squash(p).includes(squash(name)) || squash(name).includes(squash(p))) ? ', and it is a person' : ''}`);
  // Plans and bills belong to the month too, though "Spent" leaves them out.
  // Bills are shared only where they use the app, so elsewhere a shared one is still whole.
  const months = [1, 2].map((n): Month => {
    const of = new Date(new Date(`${FIRST}T00:00:00`).getFullYear(), new Date(`${FIRST}T00:00:00`).getMonth() + n, 1);
    const real = known(Date.now()).filter((p) => new Date(p.at).getMonth() === of.getMonth()).reduce((n, p) => n + (way === 'lived' ? p.mine : Math.round(p.paid) - Math.round(p.refunded ?? 0)), 0);
    return { month: dayKey(of).slice(0, 7), app: sum(s().spends.filter((x) => x.source !== 'plan' && inMonth(x.at, of) && !['invest', 'loan', 'insurance'].includes(keptApart(x) ?? ''))), real };
  });
  for (const m of months) if (Math.abs(m.app - m.real) > 1) says('monthly', `${m.month} is ${rupees(m.app)}, really ${rupees(m.real)}`);
  if (way === 'lived') {
    const renewals = person.paid.filter((p) => p.at > at(person.joined + 5, 0) && ['Netflix', 'Spotify', 'YouTube', 'JioHotstar', 'Griha Demo Home Finance'].includes(p.place));
    cards.renewals = renewals.length;
    cards.renewalsWrong = [...new Set(cards.renewalsWrong)];
    cards.called = renewals.filter((p) => calledFor.has(p)).length;
  }
  console.warn = warn;
  return { person, disk: phone.disk, rows: s().spends, categories: s().categories, seen: known(Date.now()), moves, notUnderstood, cards, sent: [...new Set(phone.sent)], said: [...listener.said.values()], unsaid: unsaid(person.plants, [...listener.said.values()]), months, held: heldBy(person, Date.now(), phone.app.accountsNow(s().told, s().spends, new Date())) };
}

/** The bank's payments as text, to compare two ways of reading the same inbox. */
export const asRead = (rows: Payment[]) => rows.map((x) => `${dayKey(new Date(x.at))} ${x.merchant} ${rupees(paidOf(x))}${x.refunded ? ` less ${rupees(x.refunded.amount)}` : ''}`).sort();
