import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import type { NowCard } from '../brain/now.ts';
import type { Nudge, NudgeLog } from '../nudges/plan.ts';

// The stores, the cards and what their buttons do are the real ones. Only the phone under them is replaced.
const PHONE: Record<string, string> = {
  'expo-router': 'export const router = { push() {} };',
  'react-native': 'export const AppState = { addEventListener: () => ({ remove() {} }) };',
  '@react-native-async-storage/async-storage': 'const m = new Map(); export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };',
};
registerHooks({ resolve: (name, context, next) => (PHONE[name] ? { url: `data:text/javascript,${encodeURIComponent(PHONE[name])}`, shortCircuit: true } : next(name, context)) });
const { knownOf } = await import('../brain/know.ts');
const { homeCards } = await import('../brain/now.ts');
const { rupees } = await import('../core/format.ts');
const { categoryState, goalState } = await import('../core/money.ts');
const { makeRoom } = await import('../core/plan.ts');
const { planNudges } = await import('../nudges/plan.ts');
const { useDid, world } = await import('../state/did.ts');
const { useJobs } = await import('../state/jobs.ts');
const { useRepeatChoices } = await import('../state/repeats.ts');
const { useStore, now } = await import('../state/store.ts');
const { act } = await import('./act.ts');
while (![useStore, useDid, useJobs, useRepeatChoices].every((s) => s.persist.hasHydrated())) await new Promise((r) => setTimeout(r, 1));

const s = () => useStore.getState();
const home = () => homeCards(world(), now());
const goTo = (at: string) => s().setDemoClock(`${at}:00`);
/** Presses a button on a card Home shows now, and returns its undo. */
function press(label: string, amount?: number) {
  const { lead, also } = home();
  const found = [lead, ...also].flatMap((k) => (k ? [...(k.choices ?? []), ...(k.action ? [k.action] : [])] : [])).find((c) => c.label === label);
  assert.ok(found, `Home has no "${label}" at ${s().demoClock}`);
  return act(found.do.kind === 'how_much' ? { kind: 'came_to', spendId: found.do.spendId, amount: amount! } : found.do);
}

const day = (d: Date) => `${String(d.getDate()).padStart(2)} ${['Jan', 'Dec'][d.getMonth() ? 1 : 0]}`;
const clock = (d: Date) => `${day(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

/** Walks the hours and writes a line whenever Home changes, something is done, or the phone speaks. The phone only plans again when something is done. */
function walk(from: string, until: string, steps: { at: string; does: string; run: () => void }[]) {
  const lines: string[] = [];
  let plan: Nudge[] = [];
  const sent: NudgeLog[] = [];
  let before = '';
  const show = () => {
    const { lead, also } = home();
    const next = `${lead?.title ?? '(quiet)'}${also.map((k) => `  +  ${k.title}`).join('')}${knownOf(world(), now()).map((k) => `  |  ${k.title}`).join('')}`;
    if (next !== before) lines.push(`${clock(now())}  home   ${next}`);
    before = next;
  };
  goTo(from);
  plan = planNudges(world(), now(), sent);
  const stops = [...steps.map((x) => ({ ...x, when: new Date(`${x.at}:00`) }))];
  for (let t = new Date(`${from}:00`); t <= new Date(`${until}:00`); t = new Date(t.getTime() + 3_600_000)) {
    for (const x of stops.filter((x) => x.when > new Date(t.getTime() - 3_600_000) && x.when <= t)) {
      goTo(x.at);
      show();
      lines.push(`${clock(x.when)}  THEY   ${x.does}`);
      x.run();
      plan = planNudges(world(), now(), sent);
      show();
    }
    for (const n of plan.filter((n) => n.when <= t && !sent.some((x) => x.id === n.id))) {
      sent.push({ id: n.id, about: n.about, at: n.when.toISOString() });
      lines.push(`${clock(n.when)}  phone  ${n.title}. ${n.body}`);
    }
    const local = new Date(t.getTime() - t.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
    goTo(local);
    show();
  }
  return lines;
}
const fresh = () => { s().leaveDemo(); s().finishSetup(true); };
const planDinner = () => {
  const plan = makeRoom({ item: 'Dinner', amount: 1200, categoryId: 'food', on: new Date(2026, 11, 31) }, { categories: s().categories, spends: s().spends, watches: useJobs.getState().watches }, now());
  useDid.getState().doIt('food', plan.steps);
};

/**
 * The sample month, hour by hour. `home` is what Home shows from then on: what leads, what
 * follows it, and after each | what it only tells.
 * `phone` is a notification arriving with the app closed. `THEY` is something the person does.
 */
const MONTH_END = `
26 Dec 18:00  home   Video streaming renews tomorrow  +  Milk, eggs and bread are due  +  You usually order around now  |  10 food orders this month  |  ₹1,699 less on shopping than usual  |  5 cab rides, ₹1,100  |  Music plan renews
26 Dec 19:30  phone  Food is tight till the month ends. ₹840 was left when you last looked. Ask me before the next one.
26 Dec 21:00  home   Video streaming renews tomorrow  +  You usually order around now  +  Headphones fit now  |  10 food orders this month  |  ₹1,699 less on shopping than usual  |  5 cab rides, ₹1,100  |  Music plan renews
26 Dec 23:04  THEY   skip a ₹500 biryani, and leave it in the budget
26 Dec 23:04  home   Video streaming renews tomorrow  +  Headphones fit now  +  Milk, eggs and bread are due  |  You kept ₹500  |  10 food orders this month  |  ₹1,699 less on shopping than usual  |  5 cab rides, ₹1,100  |  Music plan renews
27 Dec 00:00  home   Headphones fit now  +  Milk, eggs and bread are due  |  You kept ₹500  |  10 food orders this month  |  ₹1,699 less on shopping than usual  |  5 cab rides, ₹1,100  |  Music plan renews
27 Dec 10:30  THEY   plan a ₹1,200 dinner on the 31st
27 Dec 10:30  home   Milk, eggs and bread are due  |  You kept ₹500  |  10 food orders this month  |  ₹1,699 less on shopping than usual  |  5 cab rides, ₹1,100  |  Music plan renews
27 Dec 11:00  home   Milk, eggs and bread are due  |  10 food orders this month  |  ₹1,699 less on shopping than usual  |  5 cab rides, ₹1,100  |  Music plan renews
27 Dec 18:00  home   Milk, eggs and bread are due  +  You usually order around now  |  10 food orders this month  |  ₹1,699 less on shopping than usual  |  5 cab rides, ₹1,100  |  Music plan renews
27 Dec 21:00  home   You usually order around now  +  Milk, eggs and bread are due  |  10 food orders this month  |  ₹1,699 less on shopping than usual  |  5 cab rides, ₹1,100  |  Music plan renews
28 Dec 00:00  home   (quiet)  |  10 food orders this month  |  ₹1,699 less on shopping than usual  |  5 cab rides, ₹1,100  |  Music plan renews
28 Dec 18:00  home   You usually order around now  |  10 food orders this month  |  ₹1,699 less on shopping than usual  |  5 cab rides, ₹1,100  |  Music plan renews
28 Dec 19:15  THEY   say "stop telling me about food"
28 Dec 19:15  home   (quiet)  |  ₹1,699 less on shopping than usual  |  5 cab rides, ₹1,100  |  Music plan renews
31 Dec 05:00  home   ₹1,200 is ready for dinner today.  |  ₹1,699 less on shopping than usual  |  5 cab rides, ₹1,100  |  Music plan renews
31 Dec 17:00  phone  You set aside ₹1,200 for dinner today. It’s already counted, so enjoy it.
 1 Jan 00:00  home   ₹1,200 is ready for dinner today.  +  You put running shoes off till today  +  You put headphones off till today  |  Music plan renews
 1 Jan 05:00  home   What did dinner come to?  +  You put running shoes off till today  +  You put headphones off till today  |  Music plan renews
 1 Jan 09:10  THEY   answer that dinner came to ₹1,030
 1 Jan 09:10  home   December finished with ₹3,160 left.  +  You put running shoes off till today  +  You put headphones off till today  |  Music plan renews
 1 Jan 09:12  THEY   put it into Goa trip
 1 Jan 09:12  home   You put running shoes off till today  +  You put headphones off till today  |  Music plan renews
 1 Jan 11:00  phone  You put running shoes and headphones off till today. Sample prices. The last prices I saw: ₹1,599 and ₹1,499.
 2 Jan 00:00  home   (quiet)  |  Music plan renews`;

test('from a skipped biryani to the new year, hour by hour', () => {
  fresh();
  const goal = () => goalState(s().goal, s().skips, now()).saved;
  let before = 0;
  const lines = walk('2026-12-26T18:00', '2027-01-02T23:00', [
    { at: '2026-12-26T23:04', does: 'skip a ₹500 biryani, and leave it in the budget', run: () => void s().skip({ item: 'Biryani', amount: 500, categoryId: 'food', heard: '' }) },
    { at: '2026-12-27T10:30', does: 'plan a ₹1,200 dinner on the 31st', run: planDinner },
    { at: '2026-12-28T19:15', does: 'say "stop telling me about food"', run: () => useDid.getState().hush('food') },
    { at: '2027-01-01T09:10', does: 'answer that dinner came to ₹1,030', run: () => void press('Something else', 1030) },
    { at: '2027-01-01T09:12', does: 'put it into Goa trip', run: () => { before = goal(); press('Put ₹3,160 in'); assert.equal(goal(), before + 3160); } },
  ]);
  assert.equal(lines.join('\n'), MONTH_END.slice(1));
});

const NOBODY_ANSWERS = `
30 Dec 08:00  home   (quiet)  |  ₹1,699 less on shopping than usual  |  5 cab rides, ₹1,100  |  Music plan renews
31 Dec 05:00  home   ₹1,200 is ready for dinner today.  |  ₹1,699 less on shopping than usual  |  5 cab rides, ₹1,100  |  Music plan renews
31 Dec 17:00  phone  You set aside ₹1,200 for dinner today. It’s already counted, so enjoy it.
 1 Jan 00:00  home   ₹1,200 is ready for dinner today.  +  You put running shoes off till today  +  You put headphones off till today  |  Music plan renews
 1 Jan 05:00  home   What did dinner come to?  +  You put running shoes off till today  +  You put headphones off till today  |  Music plan renews
 1 Jan 11:00  phone  You put running shoes and headphones off till today. Sample prices. The last prices I saw: ₹1,599 and ₹1,499.
 1 Jan 21:00  home   You put running shoes off till today  +  You put headphones off till today  |  Music plan renews
 2 Jan 00:00  home   (quiet)  |  Music plan renews
 2 Jan 05:00  home   What did dinner come to?  |  Music plan renews
 2 Jan 21:00  home   (quiet)  |  Music plan renews
 3 Jan 00:00  home   SBI Card bill is due on 5 January  |  Music plan renews
 3 Jan 05:00  home   SBI Card bill is due on 5 January  +  What did dinner come to?  |  Music plan renews
 3 Jan 10:00  phone  Card bill of ₹6,320, due 5 January. Pay all of it and no interest is added.
 3 Jan 21:00  home   SBI Card bill is due on 5 January  |  Music plan renews
 4 Jan 00:00  home   SBI Card bill is due tomorrow  |  HDFC Mutual Fund goes out tomorrow  |  Music plan renews
 4 Jan 05:00  home   SBI Card bill is due tomorrow  +  December finished with ₹2,990 left.  |  HDFC Mutual Fund goes out tomorrow  |  Music plan renews
 4 Jan 10:00  phone  December is done. If anything is left, one tap puts it into Goa trip.
 5 Jan 00:00  home   SBI Card bill is due today  +  December finished with ₹2,990 left.  |  Music plan renews
 6 Jan 00:00  home   (quiet)  |  Bajaj Finance goes out tomorrow  |  Music plan renews`;

test('if nobody answers, the dinner is asked about for three days, then its money stays spent and December is offered', () => {
  fresh();
  goTo('2026-12-27T10:30');
  planDinner();
  useDid.getState().hush('food');
  assert.equal(walk('2026-12-30T08:00', '2027-01-06T12:00', []).join('\n'), NOBODY_ANSWERS.slice(1));
});
