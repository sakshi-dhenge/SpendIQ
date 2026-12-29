import { writeFileSync } from 'node:fs';
import { tell } from '../src/core/about.ts';
import { choicesFrom } from '../src/core/apps.ts';
import { demos, type Demo } from './demo.ts';
import type { Person } from './life.ts';
import { END, live, type Broken } from './months.ts';
import { placeFor } from '../src/core/merchants.ts';
import type { Spend, Told } from '../src/core/types.ts';
import { ownFacts } from './own.ts';
import { everyone } from './people.ts';

/**
 * An invented person's app as it stands after their quarter, for a browser to open as if it were the sample month.
 *   npm run people              writes public/people/*.json, the people of the live demo
 *   npm run people -- student   only that one
 *   node sim/browser.ts Couple  prints one of the people who test the reader, for server/dev/dev.html
 */
async function saved(person: Person, change: (main: { state: any }) => void, emi?: number) {
  const broken: Broken[] = [];
  const disk = Object.fromEntries((await live(person, 'lived', broken)).disk);
  for (const b of broken) console.error(`${b.rule} on ${b.day}: ${b.what}`);
  const main = JSON.parse(disk.spendiq);
  // The sample's rules hold for them too: a clock of their own, and nothing is ever taken for the visitor's money.
  Object.assign(main.state, { demo: true, ready: true, demoClock: new Date(END).toISOString(), readMessages: false });
  main.state.profile.lang = 'en-IN';
  change(main);
  const about = JSON.parse(disk['spendiq-about'] ?? '{"state":{"book":{"facts":[],"removed":[],"asked":[]},"verdicts":[]},"version":1}');
  about.state = ownFacts(about.state, main.state, new Date(END));
  if (emi) about.state.book = tell(about.state.book, [{ key: 'bill', subject: 'emi', value: { amount: emi } }], 'chose', new Date(END));
  return { ...disk, spendiq: JSON.stringify(main), 'spendiq-about': JSON.stringify(about) } as Record<string, string>;
}

/** Without its own, empty, each of these would be filled with the sample month's. */
const none = (version: number, state: object) => JSON.stringify({ state: { ...state, sample: true }, version });

async function demoFile({ person, budgets, goal, invests, wallet, paidFor, skips, nudges, visits, emi }: Demo) {
  const disk = await saved(person, ({ state }) => {
    Object.assign(state, { goal: { ...goal, id: 'goal', wallet }, skips, sample: { visits, nudges } });
    state.otherGoals = invests ? [invests] : [];
    if (invests) state.spends = state.spends.map((x: Spend) => (placeFor(x)?.kind === 'invest' ? { ...x, goal: invests.id } : x));
    if (paidFor) {
      const { account } = state.told.find((x: Told) => x.kind === 'balance');
      const at = new Date(paidFor.at).toISOString();
      state.spends = [...state.spends, { ...paidFor, at, id: 'goal-paid', categoryId: 'other', source: 'sms', account, goal: 'goal' }].sort((a: Spend, b: Spend) => a.at.localeCompare(b.at));
      state.told = state.told.map((x: Told) => (x.kind === 'balance' && x.account === account && x.at > at ? { ...x, amount: x.amount - paidFor.amount } : x));
    }
    state.categories = state.categories.map((c: { id: keyof Demo['budgets'] }) => ({ ...c, limit: budgets[c.id], goal: { kind: 'limit' } }));
    Object.assign(state.profile, { rent: person.rent, apps: choicesFrom(visits.map((v) => v.pkg)) });
  }, emi);
  // Whether AI may answer is the visitor's own choice, so nothing here says it.
  return {
    spendiq: disk.spendiq, 'spendiq-about': disk['spendiq-about'], 'spendiq-places': disk['spendiq-places'],
    'spendiq-jobs': none(2, { watches: [], checked: {} }), 'spendiq-did': none(2, { log: [], quiet: [], said: {} }),
    'spendiq-tells': none(1, { tells: [] }), 'spendiq-chats': none(2, { chats: [] }),
  };
}

const asked = process.argv[2];
const chosen = Object.entries(demos).filter(([id]) => !asked || id === asked);
if (chosen.length) for (const [id, make] of chosen) {
  writeFileSync(new URL(`../public/people/${id}.json`, import.meta.url), JSON.stringify(await demoFile(make())));
  console.log(id);
} else {
  const person = everyone(false).find((p) => p.who.includes(asked));
  if (!person) throw new Error(`Nobody is called "${asked}"`);
  process.stdout.write(JSON.stringify({ who: person.who, saved: await saved(person, ({ state }) => {
    if (!state.goal.target) state.goal = { name: 'Goa trip', target: 40000, startedOn: '2026-11-09', planDays: 120, picture: 'sample:beach', wallet: [] };
  }) }));
}
