import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useReducer } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { persist, type PersistStorage } from 'zustand/middleware';
import { choicesFrom } from '../core/apps.ts';
import { byDay, combinePayments, dayKey, goalId, goalsOf, hasGoal, mergeSpends, NO_GOAL, todayState, meant, withIds, withPicked, type Payment } from '../core/money.ts';
import { keptApart } from '../core/merchants.ts';
import { LANGS } from '../core/langs.ts';
import { sortedAgain } from '../core/learned.ts';
import { READER } from '../core/readerVersion.ts';
import { remember } from '../core/accountsMath.ts';
import { earlierSpends } from '../core/seedEarlier.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedOtherGoals, seedProfile, seedSkips, seedSpends, seedTold } from '../core/seed.ts';
import { paidOf, shareSpend } from '../core/share.ts';
import { sameVisit, withoutPaid, type Price } from '../core/skips.ts';
import type { Category, Goal, Intent, Profile, Skip, Spend, Told, Visit, WalletRow, Wish } from '../core/types.ts';
import { loadWords } from '../i18n/load.ts';
import type { NudgeLog } from '../nudges/plan.ts';

type Data = {
  /** Sample data runs on its own clock, so the demo month never empties out. */
  demo: boolean;
  ready: boolean;
  /** The day they started with their own money. Not set in the sample month. */
  joinedOn?: string;
  /** Demo only: the moment being shown, so the day can be scrubbed. */
  demoClock: string;
  /** Another invented person than the sample month's: when they opened their shops, and which banners they were shown. */
  sample?: { visits: Visit[]; nudges: Visit[] };
  profile: Profile;
  categories: Category[];
  /** The goal they picked. */
  goal: Goal;
  /** The ones that wait beside it, each with its own wallet and payments. */
  otherGoals: Goal[];
  spends: Payment[];
  /** What the banks last said about balances, limits and card bills. Never the messages. */
  told: Told[];
  /** Goals that are finished, with what was paid and kept for each. */
  pastGoals: Goal[];
  skips: Skip[];
  wishes: Wish[];
  /** Traits the user said are wrong. They stay hidden. */
  forgotten: string[];
  /** Whether the phone may speak up on its own. */
  nudges: boolean;
  /** Whether a shop waits five seconds behind a card while its budget is over. Off until they ask for it. */
  pause: boolean;
  /** What it has said and is about to say, so a new plan never repeats itself. */
  nudgeLog: NudgeLog[];
  /** Whether payments are read from bank messages. Android only, and only in the build that can ask for it. */
  readMessages: boolean;
  /** When messages were last read, in epoch milliseconds. The one thing kept about them. 0 means never. */
  messagesReadAt: number;
  /** The version of the reader that last read them. An older one means the rows are sorted and the messages read again. */
  readBy?: number;
};

type Actions = {
  setProfile(p: Partial<Profile>): void;
  /** Changes the picked goal. */
  setGoal(g: Partial<Goal>): void;
  /** Makes room for another goal: the picked one waits beside it, with all it has. */
  startGoal(): void;
  pickGoal(id: string): void;
  saveCategory(c: Category): void;
  /** Moves part of one monthly limit to another. The month's total stays the same. */
  moveLimit(from: string, to: string, amount: number): void;
  /** Makes one monthly limit larger, or smaller with a minus. */
  resize(id: string, by: number): void;
  /** Puts money in a goal's virtual wallet, once for each id. Nothing leaves the bank. `to` is the goal's id, and the picked one without it. */
  addToWallet(row: Omit<WalletRow, 'at'>, to?: string): void;
  /** Without `from`, whichever goal has the row. */
  takeFromWallet(id: string, from?: string): void;
  /** How much of a skip went from its budget to the goal's wallet. 0 leaves all of it in its budget. */
  markGoal(skipId: string, amount: number, to?: string): void;
  /** Whether a payment was for the goal. */
  payForGoal(spendId: string, on: boolean, to?: string): void;
  /** They left a shop. Only the demo knows the cost up front. Otherwise `priceSkip` records it later. A second tap on one visit is the same skip. */
  skipShop(s: { item: string; categoryId: string; shop?: string; amount?: number }): string;
  priceSkip(id: string, price: Price): void;
  /** These four return the id of what they added. */
  skip(i: Intent): string;
  wait(i: Intent): string;
  buy(i: Intent): string;
  plan(p: { item: string; amount: number; categoryId: string; on: string }): string;
  resolvePayment(first: string, second: string, same: boolean): void;
  /** What something planned really cost, said afterwards. Returns the payment's id, so `takeBack('buy', id)` brings the plan back. */
  cameTo(planId: string, amount: number): string | undefined;
  /** Undoes one choice by its id. Another card may have added something since. */
  takeBack(how: 'skip' | 'wait' | 'buy', id: string): void;
  dropWish(id: string): void;
  /** `settle` then puts refunds and the things bought on the payments they belong to. */
  importSpends(s: Spend[], readAt?: number, settle?: (rows: Spend[]) => Spend[]): { added: number; duplicates: number };
  /** Saves new payments, bank facts and read timestamp in one store update. */
  importBatch(s: Spend[], told: Told[], readAt?: number, settle?: (rows: Spend[]) => Spend[]): { added: number; duplicates: number };
  tell(told: Told[]): void;
  /** Closes the picked goal, and with it its wallet, so its money is free again. The one needed next is picked. Returns what brings it back. */
  finishGoal(): () => void;
  /** `usePlaces` also remembers it for the payee's other payments, unless the payee is a person or has no name. Returns what takes it back. */
  recategorise(id: string, categoryId: string): () => void;
  /** Counts only their part of a payment. Without `people`, the whole of it counts again. */
  share(id: string, people?: number): void;
  forget(traitId: string): void;
  setNudges(on: boolean): void;
  setPause(on: boolean): void;
  setReadMessages(on: boolean): void;
  finishSetup(demo: boolean): void;
  resetDemo(): void;
  /** Back to the first run, to use the app with their own money. */
  leaveDemo(): void;
  setDemoClock(iso: string): void;
};

const demoData = (lang = seedProfile.lang): Data => ({
  demo: true, ready: false, joinedOn: undefined, demoClock: DEMO_NOW, sample: undefined, profile: { ...seedProfile, lang }, categories: seedCategories, goal: seedGoal, otherGoals: seedOtherGoals, spends: [...earlierSpends, ...seedSpends], told: seedTold, pastGoals: [], skips: seedSkips, wishes: [], forgotten: [], nudges: true, pause: false, nudgeLog: [], readMessages: false, messagesReadAt: 0, readBy: READER,
});

/** The sample month was started again. Undoing a removal can also empty `forgotten`, so a second list is checked. */
export const sampleRestarted = (a: Data, b: Data) => a.demo && a.wishes !== b.wishes && a.forgotten !== b.forgotten && !a.forgotten.length;

/** The sample month has just ended, whether the person went back to the first run or straight to their own money. */
export const sampleLeft = (a: Data, b: Data) => b.demo && b.ready && !(a.demo && a.ready);

type Chosen = (s: Spend, categoryId: string) => (() => void) | undefined;
let chosen: Chosen = () => undefined;
/** `state/places.ts` needs this store, so it can't be imported here. */
export const onRecategorise = (f: Chosen) => { chosen = f; };

type ImportSettle = (rows: Payment[]) => Payment[];
let importSettle: ImportSettle = (rows) => rows;
/** Lets `state/places.ts` apply learned payees inside the same store write as the import. */
export const onImportSettle = (f: ImportSettle) => { importSettle = f; };

const sameTold = (a: Told[], b: Told[]) =>
  a.length === b.length && a.every((x, i) => {
    const y = b[i];
    return x.kind === y.kind && x.account === y.account && x.at === y.at && x.amount === y.amount && x.due === y.due && x.least === y.least && x.via === y.via && x.early === y.early;
  });

const id = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function samePayment({ spends }: Pick<Data, 'spends'>): [Payment, Payment] | undefined {
  // The latest first: one from months ago must not stand before one from today.
  for (const row of spends.filter((s) => s.possibleDuplicateOf).sort((a, b) => b.at.localeCompare(a.at))) {
    const other = spends.find((s) => s.id === row.possibleDuplicateOf);
    if (other && !(other.ref && row.ref && other.ref !== row.ref)) return [other, row];
  }
}

function fillPlans(rows: Payment[], start: number) {
  const plans = rows.slice(0, start).filter(s => s.source === 'plan');
  if (!plans.length) return rows;
  const used = new Set<Spend>();
  const result = rows.slice();
  for (let i = start; i < rows.length; i++) {
    const row = rows[i];
    if (row.source === 'plan') continue;
    const time = new Date(row.at);
    const today = dayKey(time);
    const yesterday = time.getHours() < 4 && dayKey(new Date(time.getFullYear(), time.getMonth(), time.getDate() - 1));
    const reservation = plans.find(p => !used.has(p) && p.categoryId === row.categoryId && meant(p, { merchant: row.merchant, amount: paidOf(row) }) && (dayKey(new Date(p.at)) === today || dayKey(new Date(p.at)) === yesterday));
    if (reservation) {
      used.add(reservation);
      result[i] = { ...row, planned: true, reservation };
    }
  }
  return result.filter(s => !used.has(s));
}

const withoutRow = (goal: Goal, gone: string): Goal => (goal.wallet?.some((r) => r.id === gone) ? { ...goal, wallet: goal.wallet.filter((r) => r.id !== gone) } : goal);
const withRow = (goal: Goal, row: WalletRow): Goal => ({ ...goal, wallet: [...(goal.wallet ?? []).filter((r) => r.id !== row.id), row] });

type Live = Pick<Data, 'goal' | 'otherGoals'>;
/** Changes one goal, picked or not. One that isn't there any more is left alone. */
const inGoal = (s: Live, id: string | undefined, change: (g: Goal) => Goal): Partial<Live> =>
  id === undefined || (hasGoal(s.goal) && goalId(s.goal) === id) ? { goal: change(s.goal) } : { otherGoals: s.otherGoals.map((g) => (goalId(g) === id ? change(g) : g)) };
const rowGone = (s: Live, gone: string): Live => ({ goal: withoutRow(s.goal, gone), otherGoals: s.otherGoals.some((g) => withoutRow(g, gone) !== g) ? s.otherGoals.map((g) => withoutRow(g, gone)) : s.otherGoals });
/** The picked goal has gone, so the one that is needed next is picked. */
const nextGoal = ({ goal, otherGoals }: Live): Live => { const [next] = byDay(otherGoals); return next ? { goal: next, otherGoals: otherGoals.filter((g) => g !== next) } : { goal: { ...goal, ...NO_GOAL }, otherGoals }; };

function undoSkip({ skips, spends, ...live }: Pick<Data, 'skips' | 'spends' | 'goal' | 'otherGoals'>, gone: string) {
  const reservation = skips.find((x) => x.id === gone)?.reservation;
  return { skips: skips.filter((x) => x.id !== gone), ...rowGone(live, gone), ...(reservation && { spends: [...spends, reservation] }) };
}

function undoBuy(rows: Payment[], gone: string) {
  const reservation = rows.find(x => x.id === gone)?.reservation;
  const rest = rows.filter(x => x.id !== gone);
  if (reservation) rest.unshift(reservation);
  return rest;
}

/** Makes a change to the payments, and returns what puts back the rows it touched. Rows added since then stay. */
export function undoable(change: () => void): () => void {
  const before = useStore.getState().spends;
  change();
  const after = useStore.getState().spends;
  const [had, has] = [new Set(before), new Set(after)];
  const lost = before.filter((x) => !has.has(x));
  const out = new Set(after.filter((x) => !had.has(x)).map((x) => x.id));
  return () => useStore.setState((s) => ({ spends: [...s.spends.filter((x) => !out.has(x.id)), ...lost] }));
}

/** A SIP that was for a goal goes on being for it, for as long as they have that goal. */
function feeds(rows: Payment[], had: Set<string>, s: Live): Payment[] {
  const live = new Set(goalsOf(s).map(goalId));
  const before = rows.filter((x) => x.goal && live.has(x.goal) && had.has(x.id) && keptApart(x) === 'invest');
  if (!before.length) return rows;
  return rows.map((x) => { const last = had.has(x.id) || x.goal ? undefined : before.findLast((y) => y.merchant === x.merchant && y.amount === x.amount); return last ? { ...x, goal: last.goal } : x; });
}

const version = 1;
const date = (x: string) => typeof x === 'string' && Number.isFinite(Date.parse(x));
const times = (xs: Visit[] | undefined) => Array.isArray(xs) && xs.every(x => typeof x?.pkg === 'string' && Number.isFinite(x.at));
const strings = (xs: string[]) => Array.isArray(xs) && xs.every(x => typeof x === 'string');
const switches = (x: Record<string, boolean>) => !!x && typeof x === 'object' && Object.values(x).every((v) => typeof v === 'boolean');
const purchase = (x: Spend | Skip | Wish) => x && Number.isFinite(x.amount) && typeof x.categoryId === 'string';
const validSpend = (x: Payment) => purchase(x) && date(x.at) && typeof x.merchant === 'string' && typeof x.source === 'string' &&
  (x.id === undefined || typeof x.id === 'string') && (x.matchedIds === undefined || strings(x.matchedIds)) &&
  (!x.shared || (Number.isFinite(x.shared.paid) && Number.isFinite(x.shared.people)));

/** A sample month saved by an older version doesn't say which shop its own skips were at. */
const shopOfSample = (x: Skip): Skip => { const shop = !x.shop && seedSkips.find((y) => y.id === x.id)?.shop; return shop ? { ...x, shop } : x; };

/**
 * Until 29 December 2026 a goal grew by itself, a little each day. That was a plan and not money, so only what they really gave it is kept:
 * the skips they sent there, free money, and what a month had left. Those last two were rows among the skips.
 */
function withWallet({ goal, skips }: Pick<Data, 'goal' | 'skips'>): Pick<Data, 'goal' | 'skips'> {
  if (goal.wallet) return { goal, skips };
  const wallet = skips.filter((k) => k.goal && k.at >= goal.startedOn).map((k): WalletRow => ({ id: k.id.replace(/^sweep-/, 'left-'), at: k.at, amount: k.goal!, by: k.categoryId ? 'skip' : k.id.startsWith('sweep-') ? 'left' : 'free' }));
  return { goal: { ...goal, wallet }, skips: skips.filter((k) => k.categoryId !== '').map((k) => (k.goal === undefined ? { ...k, goal: 0 } : k)) };
}

function restore(s: Data): Data {
  /** Until 29 December 2026 the profile had a list of the apps that were on. */
  const { watchedApps, ...profile } = (s.profile ?? {}) as Profile & { watchedApps?: string[] };
  const { goal, spends, categories, skips = [], wishes = [], forgotten = [], nudgeLog = [] } = s;
  if (typeof s.demo !== 'boolean' || typeof s.ready !== 'boolean' || (s.demo && !date(s.demoClock)) ||
      !LANGS.includes(profile?.lang) || (watchedApps !== undefined && !strings(watchedApps)) || (profile.apps !== undefined && !switches(profile.apps)) ||
      !Number.isFinite(profile.monthlyPay) ||
      typeof goal?.name !== 'string' || !date(goal.startedOn) || !Number.isFinite(goal.target) || !Number.isFinite(goal.planDays) ||
      !Array.isArray(categories) || !categories.length || !categories.every(c => typeof c?.id === 'string' && typeof c.name === 'string' && Number.isFinite(c.limit) && c.goal?.kind) ||
      !Array.isArray(spends) || !spends.every(x => validSpend(x) && (!x.reservation || validSpend(x.reservation))) ||
      !Array.isArray(skips) || !skips.every(x => purchase(x) && date(x.at) && typeof x.item === 'string' && (!x.range || Number.isFinite(x.range.from))) ||
      !Array.isArray(wishes) || !wishes.every(x => purchase(x) && date(x.addedAt) && date(x.readyAt) && typeof x.item === 'string') ||
      !strings(forgotten) || !Array.isArray(nudgeLog) || !nudgeLog.every(x => typeof x?.id === 'string' && typeof x.about === 'string' && date(x.at))) {
    throw Error('Unreadable saved data');
  }
  // The sample month tells one story from its bank to its goal, so an older one starts again.
  if (s.demo && !goal.wallet && !s.sample) return { ...demoData(profile.lang), ready: s.ready, nudges: s.nudges !== false, pause: s.pause === true };
  const kept = withWallet({ goal, skips });
  return {
    ready: s.ready, demo: s.demo, demoClock: s.demoClock ?? DEMO_NOW, joinedOn: s.joinedOn,
    ...(s.demo && times(s.sample?.visits) && times(s.sample?.nudges) && { sample: s.sample }),
    profile: watchedApps && !profile.apps ? { ...profile, apps: choicesFrom(watchedApps) } : profile, goal: kept.goal, otherGoals: Array.isArray(s.otherGoals) ? s.otherGoals.filter((g) => typeof g?.name === 'string' && date(g.startedOn) && Number.isFinite(g.target) && Number.isFinite(g.planDays) && hasGoal(g)) : [], categories, spends: s.demo || s.readBy === READER ? withIds(spends) : sortedAgain(withIds(spends)), skips: s.demo ? kept.skips.map(shopOfSample) : kept.skips, wishes, forgotten, nudgeLog,
    told: (Array.isArray(s.told) ? s.told : s.demo ? seedTold : []).filter((x) => typeof x?.account === 'string' && Number.isFinite(x.amount) && date(x.at)), pastGoals: Array.isArray(s.pastGoals) ? s.pastGoals.filter((g) => typeof g?.name === 'string' && Number.isFinite(g.target)) : [],
    nudges: s.nudges !== false, pause: s.pause === true, readMessages: s.readMessages === true,
    messagesReadAt: Number.isFinite(s.messagesReadAt) ? s.messagesReadAt : 0, readBy: s.readBy,
  };
}

/** The words of the saved language come before anything is drawn or written with them, also while the app is closed. A page on a slow network opens in English, and `useLateWords` draws it again. */
const WORDS_MS = 1500;
const inTime = (work: Promise<unknown>, ms: number) => new Promise<void>((done) => {
  const timer = setTimeout(done, ms);
  void work.finally(() => { clearTimeout(timer); done(); });
});

// A failed read must leave the original bytes untouched, even when another store writes during startup.
let writable = false;
const saved: PersistStorage<Data> = {
  async getItem(key) {
    writable = false;
    const raw = await AsyncStorage.getItem(key);
    if (raw === null) { writable = true; return null; }
    const copy = JSON.parse(raw);
    if (![undefined, 0, version].includes(copy.version)) throw Error('Unsupported saved version');
    const state = restore(copy.state);
    writable = true;
    await inTime(loadWords(state.profile.lang), WORDS_MS);
    return { state, version };
  },
  async setItem(key, value) {
    if (writable) await AsyncStorage.setItem(key, JSON.stringify(value));
  },
  removeItem: key => AsyncStorage.removeItem(key),
};

export const useStore = create<Data & Actions>()(
  persist<Data & Actions, [], [], Data>(
    (set, get) => ({
      ...demoData(),
      setProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p } })),
      // Another first day is another goal, with an empty wallet: what the last one held is free again.
      setGoal: (g) => set((s) => ({ goal: { ...s.goal, ...(g.startedOn && (g.startedOn !== s.goal.startedOn || g.name !== s.goal.name && !hasGoal(s.goal)) && { id: id(), wallet: [], paused: undefined }), ...g } })),
      startGoal: () => set((s) => ({ otherGoals: hasGoal(s.goal) ? [...s.otherGoals, s.goal] : s.otherGoals, goal: { ...s.goal, ...NO_GOAL } })),
      pickGoal: (which) => set((s) => { const { goal, otherGoals } = withPicked(s, which); return { goal, otherGoals }; }),
      saveCategory: (c) =>
        set((s) => ({ categories: s.categories.some((x) => x.id === c.id) ? s.categories.map((x) => (x.id === c.id ? c : x)) : [...s.categories, c] })),
      moveLimit: (from, to, amount) =>
        set((s) => ({ categories: s.categories.map((x) => (x.id === from ? { ...x, limit: x.limit - amount } : x.id === to ? { ...x, limit: x.limit + amount } : x)) })),
      resize: (which, by) => set((s) => ({ categories: s.categories.map((x) => (x.id === which ? { ...x, limit: x.limit + by } : x)) })),
      addToWallet: (row, to) => set((s) => inGoal(s, to, (g) => withRow(g, { ...row, at: now().toISOString() }))),
      takeFromWallet: (row, from) => set((s) => (from === undefined ? rowGone(s, row) : inGoal(s, from, (g) => withoutRow(g, row)))),
      markGoal: (which, amount, to) => set((s) => ({
        skips: s.skips.map((x) => (x.id === which ? { ...x, goal: amount } : x)),
        ...(amount > 0 ? inGoal(s, to, (g) => withRow(g, { id: which, at: now().toISOString(), amount, by: 'skip' })) : rowGone(s, which)),
      })),
      payForGoal: (which, on, to) => set((s) => ({ spends: s.spends.map((x) => (x.id === which ? { ...x, goal: on ? to ?? goalId(s.goal) : undefined } : x)) })),
      skip: ({ item, amount, categoryId }) => {
        const { categories, spends } = get();
        const c = categories.find((x) => x.id === categoryId);
        const plan = c && todayState(c, spends, now()).plan;
        const reservation = plan && meant(plan, { merchant: item, amount }) ? plan : undefined;
        const added: Skip = { id: id(), at: now().toISOString(), item, amount, categoryId, goal: 0, ...(reservation && { reservation }) };
        set((s) => ({ skips: [...s.skips, added], ...(reservation && { spends: s.spends.filter((x) => x !== reservation) }) }));
        return added.id;
      },
      skipShop: ({ item, categoryId, shop, amount }) => {
        const same = sameVisit(get().skips, shop, now());
        if (same) {
          if (amount !== undefined) get().priceSkip(same.id, { amount });
          return same.id;
        }
        const added: Skip = { id: id(), at: now().toISOString(), item, amount: amount ?? 0, categoryId, goal: 0, ...(shop && { shop }) };
        set((s) => ({ skips: [...s.skips, added] }));
        return added.id;
      },
      priceSkip: (which, { amount, range }) => set((s) => ({ skips: s.skips.map((x) => (x.id === which ? { ...x, amount, range } : x)) })),
      wait: ({ item, amount, categoryId }) => {
        const t = now();
        const added: Wish = { id: id(), item, amount, categoryId, addedAt: t.toISOString(), readyAt: new Date(t.getTime() + 86_400_000).toISOString() };
        set((s) => ({ wishes: [...s.wishes, added] }));
        return added.id;
      },
      buy: ({ item, amount, categoryId, planned }) => {
        const { spends } = get();
        const at = now();
        const bank = spends.findLast(x => x.source === 'sms' && paidOf(x) === amount && Math.abs(+at - Date.parse(x.at)) <= 10 * 60_000);
        const added: Payment = {
          id: id(), at: at.toISOString(), merchant: item, amount, categoryId, source: 'moment',
          ...(planned && { planned }), ...(bank && { possibleDuplicateOf: bank.id }),
        };
        set({ spends: fillPlans([...spends, added], spends.length) });
        return added.id;
      },
      plan: ({ item, amount, categoryId, on }) => {
        const added: Spend = { id: id(), at: on + 'T18:00:00', merchant: item, amount, categoryId, source: 'plan' };
        set((s) => ({ spends: [...s.spends, added] }));
        return added.id;
      },
      cameTo: (planId, amount) => {
        const { spends } = get();
        const plan = spends.find((x) => x.id === planId && x.source === 'plan');
        if (!plan) return undefined;
        // The bank may have told us already, under a name that didn't look like the plan. Then they are asked if it is the same.
        const bank = spends.find((x) => (x.source === 'sms' || x.source === 'statement') && paidOf(x) === amount && dayKey(new Date(x.at)) === dayKey(new Date(plan.at)));
        const paid: Payment = { id: id(), at: plan.at, merchant: plan.merchant, amount, categoryId: plan.categoryId, source: 'manual', planned: true, reservation: plan, ...(bank && { possibleDuplicateOf: bank.id }) };
        set({ spends: [...spends.filter((x) => x !== plan), paid] });
        return paid.id;
      },
      takeBack: (how, gone) =>
        set((s) => (how === 'skip' ? undoSkip(s, gone) : how === 'wait' ? { wishes: s.wishes.filter((x) => x.id !== gone) } : { spends: undoBuy(s.spends, gone) })),
      dropWish: (w) => set((s) => ({ wishes: s.wishes.filter((x) => x.id !== w) })),
      importSpends: (incoming, readAt, settle = (rows) => rows) => get().importBatch(incoming, [], readAt, settle),
      importBatch: (incoming, facts, readAt, settle = (rows) => rows) => {
        const { spends, told, skips } = get();
        const r = mergeSpends(spends, incoming);
        const merged = r.ledger === spends ? spends : fillPlans(r.ledger, spends.length);
        const had = new Set(spends.map((s) => s.id));
        const settled = importSettle(settle(merged));
        const rows = settled === spends ? spends : feeds(settled, had, get());
        const nextTold = facts.length ? remember(told, facts) : told;
        const toldChanged = nextTold !== told && !sameTold(told, nextTold);
        const kept = rows === spends ? skips : withoutPaid(skips, rows.filter((s) => !had.has(s.id)));
        if (rows !== spends || toldChanged || readAt !== undefined) {
          set({
            ...(rows !== spends && { spends: rows }),
            ...(kept !== skips && { skips: kept }),
            ...(toldChanged && { told: nextTold }),
            ...(readAt !== undefined && { messagesReadAt: readAt, readBy: READER }),
          });
        }
        return { added: r.added.length, duplicates: r.duplicates.length };
      },
      resolvePayment: (first, second, same) => {
        const { spends } = get();
        const pair = samePayment({ spends });
        if (!pair || pair[0].id !== first || pair[1].id !== second) return;
        const [a, b] = pair;
        if (same) {
          const merged = combinePayments(a, b);
          if (b.reservation && !a.reservation) {
            merged.reservation = b.reservation;
            merged.planned = true;
          }
          const rest = a.reservation ? undoBuy(spends, second) : spends.filter(s => s !== b);
          set({ spends: rest.map(s => s === a ? merged : s) });
        } else {
          set({ spends: spends.map(s => s === b ? { ...s, possibleDuplicateOf: undefined } : s) });
        }
      },
      recategorise: (sid, categoryId) => {
        const row = get().spends.find((x) => x.id === sid);
        set((s) => ({ spends: s.spends.map((x) => (x.id === sid ? { ...x, categoryId, needsReview: false } : x)) }));
        const forget = row && chosen(row, categoryId);
        return () => {
          forget?.();
          set((s) => ({ spends: s.spends.map((x) => (x.id === sid && row ? { ...x, categoryId: row.categoryId, needsReview: row.needsReview, place: row.place } : x)) }));
        };
      },
      tell: (facts) => {
        if (!facts.length) return;
        const { told } = get();
        const next = remember(told, facts);
        if (!sameTold(told, next)) set({ told: next });
      },
      finishGoal: () => {
        const { goal } = get();
        set((s) => ({ pastGoals: [...s.pastGoals, s.goal], ...nextGoal(s) }));
        return () => set((s) => ({ pastGoals: s.pastGoals.filter((g) => g !== goal), goal, otherGoals: goalsOf(s).filter((g) => goalId(g) !== goalId(goal)) }));
      },
      share: (sid, people) => set((s) => ({ spends: s.spends.map((x) => (x.id === sid ? shareSpend(x, people) : x)) })),
      forget: (t) => set((s) => ({ forgotten: [...s.forgotten, t] })),
      setNudges: (nudges) => set({ nudges }),
      setPause: (pause) => set({ pause }),
      setReadMessages: (readMessages) => set({ readMessages }),
      finishSetup: (demo) =>
        set((s) =>
          demo ? { ready: true, demo } : { ready: true, demo, sample: undefined, joinedOn: dayKey(new Date()), spends: [], told: [], pastGoals: [], skips: [], wishes: [], otherGoals: [], goal: { ...s.goal, id: id(), wallet: [], picture: undefined, startedOn: dayKey(new Date()) } },
        ),
      setDemoClock: (demoClock) => set({ demoClock }),
      resetDemo: () => set((s) => ({ ...demoData(s.profile.lang), ready: true, nudges: s.nudges, pause: s.pause })),
      leaveDemo: () => set((s) => demoData(s.profile.lang)),
    }),
    {
      name: 'spendiq', version, storage: saved,
    },
  ),
);

const clockOf = (s: { demo: boolean; demoClock: string }): Date => (s.demo ? new Date(s.demoClock) : new Date());

export const now = (): Date => clockOf(useStore.getState());

// One shared half-hour clock for all mounted screens, paused whenever the app is hidden.
const clockListeners = new Set<() => void>();
let clockTimer: ReturnType<typeof setTimeout> | undefined;
let clockAppSub: { remove(): void } | undefined;
let clockHidden = false;

function armClock() {
  clearTimeout(clockTimer);
  clockTimer = undefined;
  if (!clockListeners.size || clockHidden) return;
  clockTimer = setTimeout(() => {
    for (const f of clockListeners) f();
    armClock();
  }, 1_800_000 - (Date.now() % 1_800_000) + 500);
}

function subscribeClock(listener: () => void) {
  clockListeners.add(listener);
  if (!clockAppSub) {
    clockHidden = AppState.currentState !== undefined && AppState.currentState !== 'active';
    clockAppSub = AppState.addEventListener('change', (s) => {
      clockHidden = s !== 'active';
      if (clockHidden) {
        clearTimeout(clockTimer);
        clockTimer = undefined;
      } else {
        for (const f of clockListeners) f();
        armClock();
      }
    });
  }
  if (!clockTimer && !clockHidden) armClock();
  return () => {
    clockListeners.delete(listener);
    if (!clockListeners.size) {
      clearTimeout(clockTimer);
      clockTimer = undefined;
      clockAppSub?.remove();
      clockAppSub = undefined;
    }
  };
}

/** Re-renders when the demo clock moves, and in real use every half hour and on returning to the app. */
export const useNow = (): Date => {
  useStore((s) => s.demoClock);
  const demo = useStore((s) => s.demo);
  const [, tick] = useReducer((n: number) => n + 1, 0);
  useEffect(() => (demo ? undefined : subscribeClock(tick)), [demo]);
  return now();
};
