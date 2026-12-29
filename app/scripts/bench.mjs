import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { execFileSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';

// Stub native/RN modules so real stores, guard, and nudges run in Node.
const counters = {
  diskReads: 0,
  diskWrites: 0,
  diskWritesByKey: Object.create(null),
  diskBytesWritten: 0,
  guardConfigures: 0,
  notifSchedules: 0,
  notifCancels: 0,
  placesApiCalls: 0,
  inboxReads: 0,
};
const disk = new Map();
const wakeListeners = [];
let mockInbox = [];
let mockMailBatches = [];

Object.assign(globalThis, {
  __bench: {
    counters,
    disk,
    wakeListeners,
    getInbox: () => mockInbox,
    getMailBatches: () => mockMailBatches,
  },
});

const STUBS = {
  'react-native': `
    export const Platform = { OS: 'android' };
    export const Linking = { openSettings: async () => {} };
    export const AppState = {
      currentState: 'active',
      addEventListener: (_, f) => {
        globalThis.__bench.wakeListeners.push(f);
        return { remove() {} };
      },
    };
  `,
  '@react-native-async-storage/async-storage': `
    const { disk, counters } = globalThis.__bench;
    export default {
      getItem: async (k) => { counters.diskReads++; return disk.get(k) ?? null; },
      setItem: async (k, v) => {
        counters.diskWrites++;
        counters.diskWritesByKey[k] = (counters.diskWritesByKey[k] ?? 0) + 1;
        counters.diskBytesWritten += v.length;
        disk.set(k, v);
      },
      removeItem: async (k) => { disk.delete(k); },
    };
  `,
  'expo-notifications': `
    const { counters } = globalThis.__bench;
    let scheduled = [];
    export const AndroidImportance = { DEFAULT: 3 };
    export const SchedulableTriggerInputTypes = { DATE: 'date', TIME_INTERVAL: 'timeInterval' };
    export const setNotificationHandler = () => {};
    export const setNotificationChannelAsync = async () => {};
    export const getPermissionsAsync = async () => ({ granted: true, canAskAgain: true });
    export const requestPermissionsAsync = async () => ({ granted: true });
    export const getAllScheduledNotificationsAsync = async () => scheduled.map((identifier) => ({ identifier }));
    export const cancelScheduledNotificationAsync = async (id) => {
      counters.notifCancels++;
      scheduled = scheduled.filter((x) => x !== id);
    };
    export const scheduleNotificationAsync = async ({ identifier }) => {
      counters.notifSchedules++;
      scheduled.push(identifier);
    };
    export const getLastNotificationResponse = () => null;
    export const clearLastNotificationResponse = () => {};
    export const addNotificationResponseReceivedListener = () => ({ remove() {} });
  `,
  'expo-router': `
    export const router = { navigate: () => {} };
  `,
  'expo-file-system': `
    export class File { constructor() {} exists = false; copy() {} delete() {} }
    export const Paths = { document: { list: () => [] } };
  `,
  'guard/index': `
    const { counters, getInbox } = globalThis.__bench;
    export const guard = {
      platform: 'android',
      permissions: async () => ({ messages: 'granted', usage: 'granted', live: 'granted', overlay: 'denied', notifications: 'granted' }),
      isRunning: async () => true,
      start: async () => {},
      configure: async () => { counters.guardConfigures++; },
      messagesSince: async (since) => {
        counters.inboxReads++;
        return getInbox().filter((m) => m.at > since);
      },
      onInboxChanged: () => () => {},
      mailToken: async () => null,
      clearMailToken: async () => {},
      revokeMail: async () => {},
    };
  `,
  'services/coach': `
    const { counters } = globalThis.__bench;
    export const coach = {
      mode: 'live',
      places: async (names) => { counters.placesApiCalls++; return []; },
    };
  `,
};

const mode = process.argv[2] ?? 'bench';
const useHead = mode === 'head';
const OWNED_CHANGED = new Set([
  'core/subscriptions.ts', 'core/repeats.ts', 'core/money.ts', 'core/accounts.ts', 'core/moneyNow.ts',
  'core/heat.ts', 'core/messageImport.ts', 'brain/traits.ts', 'brain/now.ts', 'brain/question.ts',
  'brain/insights/look.ts', 'brain/insights/index.ts', 'brain/insights/month.ts',
  'brain/insights/double.ts', 'brain/insights/fees.ts', 'brain/insights/refund.ts',
  'nudges/plan.ts', 'nudges/index.ts', 'guard/sync.ts', 'guard/messages.ts',
  'state/store.ts', 'state/did.ts', 'state/about.ts', 'state/places.ts',
]);
const SRC_BASE = new URL('../src/', import.meta.url).href;
const headSource = new Map();

registerHooks({
  resolve(specifier, context, next) {
    if (STUBS[specifier]) {
      return { url: `data:text/javascript,${encodeURIComponent(STUBS[specifier])}`, shortCircuit: true };
    }
    if ((specifier === './index' || specifier === '../guard') && context.parentURL?.includes('/src/')) {
      if (specifier === './index' && context.parentURL.includes('/src/guard/')) {
        return { url: `data:text/javascript,${encodeURIComponent(STUBS['guard/index'])}`, shortCircuit: true };
      }
      if (specifier === '../guard') {
        return { url: `data:text/javascript,${encodeURIComponent(STUBS['guard/index'])}`, shortCircuit: true };
      }
    }
    if (specifier.endsWith('/services/coach.ts')) {
      return { url: `data:text/javascript,${encodeURIComponent(STUBS['services/coach'])}`, shortCircuit: true };
    }
    const found = next(specifier, context);
    if ((useHead || context.parentURL?.includes('?head=1')) && found.url.startsWith(SRC_BASE)) {
      return { ...found, url: `${found.url.split('?')[0]}?head=1` };
    }
    return found;
  },
  load(url, context, next) {
    if (!url.includes('?head=1') || !url.startsWith(SRC_BASE)) return next(url, context);
    const rel = url.slice(SRC_BASE.length).split('?')[0];
    if (!OWNED_CHANGED.has(rel)) return next(url.split('?')[0], context);
    if (!headSource.has(rel)) {
      const raw = execFileSync('git', ['show', `HEAD:app/src/${rel}`], { encoding: 'utf8' });
      headSource.set(rel, stripTypeScriptTypes(raw));
    }
    return { format: 'module', source: headSource.get(rel), shortCircuit: true };
  },
});

const { everyone } = await import('../sim/people.ts');
const { spendFromMessage } = await import('../src/core/bankMessages.ts');
const { accountsNow, remember } = await import('../src/core/accounts.ts');
const { toldBy } = await import('../src/core/toldBy.ts');
const { mergeSpends, categoryState, monthState, dayTotals, cumulative, goalState, dayKey } = await import('../src/core/money.ts');
const { upcoming, running, monthlyLoans } = await import('../src/core/repeats.ts');
const { moneyNow } = await import('../src/core/moneyNow.ts');
const { paceOf } = await import('../src/core/pace.ts');
const { daysOf } = await import('../src/core/days.ts');
const { usualDay, costlyDay } = await import('../src/core/heat.ts');
const { splitOf, apartOf } = await import('../src/core/where.ts');
const { seedCategories, seedGoal, seedProfile, seedSkips } = await import('../src/core/seed.ts');
const { learn } = await import('../src/brain/traits.ts');
const { nowCards, homeCards } = await import('../src/brain/now.ts');
const { knownOf, goalKnown } = await import('../src/brain/know.ts');
const { insightsOf } = await import('../src/brain/insights/index.ts');
const { homeQuestion } = await import('../src/brain/question.ts');
const { emptyBook } = await import('../src/core/about.ts');
const { planNudges, nudgeForNow } = await import('../src/nudges/plan.ts');
const { widgetOn } = await import('../src/guard/widget.ts');
const { importMessages, importMail, READER } = await import('../src/core/messageImport.ts');
const { useStore } = await import('../src/state/store.ts');
const { useDid, world } = await import('../src/state/did.ts');
const { useAbout } = await import('../src/state/about.ts');
const { useJobs } = await import('../src/state/jobs.ts');
const { useNotes } = await import('../src/state/notes.ts');
const { usePlaces } = await import('../src/state/places.ts');
const { useRepeatChoices } = await import('../src/state/repeats.ts');
const { startGuardSync, guardSaved } = await import('../src/guard/sync.ts');
const { startMessages, checkMessages } = await import('../src/guard/messages.ts');
const { startNudges } = await import('../src/nudges/index.ts');
const { readWhileClosed } = await import('../src/guard/whileClosed.ts');

const waitHydrate = async () => {
  const all = [useStore, useDid, useAbout, useJobs, useNotes, usePlaces, useRepeatChoices];
  while (!all.every((s) => s.persist.hasHydrated())) await new Promise((r) => setTimeout(r, 2));
};
await waitHydrate();

const DAY = 86_400_000;
const simPeople = everyone(true);

/** Shift an ISO timestamp or epoch ms by `deltaDays` days. */
function shiftIso(iso, deltaDays) {
  const d = new Date(Date.parse(iso) + deltaDays * DAY);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** Build a realistic ledger of `targetCount` payments from the invented people in app/sim. */
function buildLedger(targetCount) {
  const base = simPeople.map((p) => {
    const rawSpends = p.inbox.flatMap((m) => spendFromMessage(m) ?? []);
    const spends = mergeSpends([], rawSpends).ledger;
    const told = remember([], p.inbox.flatMap(toldBy));
    return { who: p.who, spends, told, inbox: p.inbox, pay: p.pay, rent: p.rent };
  });

  // Base window is 90 days ending 2026-12-27. We stack backwards in 90-day slices so recent months have full activity.
  const allSpends = [];
  const allTold = [];
  let slice = 0;
  let seq = 0;
  while (allSpends.length < targetCount) {
    const deltaDays = -slice * 90;
    for (const p of base) {
      for (const s of p.spends) {
        if (allSpends.length >= targetCount) break;
        const shiftedAt = deltaDays === 0 ? s.at : shiftIso(s.at, deltaDays);
        allSpends.push({
          ...s,
          id: `sim-${slice}-${seq++}-${s.id}`,
          at: shiftedAt,
          ...(s.ref ? { ref: `${slice}${s.ref}` } : {}),
        });
      }
      if (slice === 0) {
        for (const t of p.told) allTold.push(t);
      }
    }
    slice++;
  }

  const now = new Date('2026-12-26T20:15:00');
  const categories = seedCategories.map((c) => ({ ...c }));
  const goal = { ...seedGoal, startedOn: '2026-10-01' };
  const profile = { ...seedProfile, monthlyPay: 82000, rent: 21000 };
  const skips = seedSkips.map((k, i) => ({ ...k, id: `sk-${i}`, at: shiftIso(k.at, 30) }));
  const told = remember([], allTold);

  // Build 100 fresh texts dated right around `now` (last 24h) for import benchmark.
  const freshTexts = [];
  const templateInbox = simPeople.flatMap((p) => p.inbox).filter((m) => spendFromMessage(m));
  for (let i = 0; i < 100; i++) {
    const src = templateInbox[i % templateInbox.length];
    const at = now.getTime() + (i + 1) * 10_000;
    // Give each a unique ref/amount slight tweak so ~85 are new and ~15 duplicate
    const text = i < 85
      ? src.text.replace(/\b\d{10,12}\b/, String(700000000000 + i))
      : src.text;
    freshTexts.push({ rowId: `fresh-${i}`, from: src.from, text, at });
  }

  return {
    now,
    categories,
    goal,
    profile,
    skips,
    wishes: [],
    spends: allSpends,
    told,
    freshTexts,
  };
}

function resetCounters() {
  counters.diskReads = 0;
  counters.diskWrites = 0;
  for (const k of Object.keys(counters.diskWritesByKey)) delete counters.diskWritesByKey[k];
  counters.diskBytesWritten = 0;
  counters.guardConfigures = 0;
  counters.notifSchedules = 0;
  counters.notifCancels = 0;
  counters.placesApiCalls = 0;
  counters.inboxReads = 0;
}

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

function benchMedian(runs, fn) {
  const times = [];
  for (let i = 0; i < runs; i++) {
    const t0 = performance.now();
    fn(i);
    times.push(performance.now() - t0);
  }
  return median(times);
}

async function benchMedianAsync(runs, fn, setup = async () => {}, teardown = async () => {}) {
  const times = [];
  for (let i = 0; i < runs; i++) {
    await setup(i);
    const t0 = performance.now();
    await fn(i);
    times.push(performance.now() - t0);
    await teardown(i);
  }
  return median(times);
}

function makeLedgerObj(data, cloneSpends = false) {
  return {
    categories: data.categories,
    spends: cloneSpends ? data.spends.slice() : data.spends,
    skips: data.skips,
    wishes: data.wishes,
    goal: data.goal,
    joinedOn: '2026-09-28',
    profile: data.profile,
    told: data.told,
    choices: {},
    quiet: [],
    log: [],
    said: {},
    demo: false,
  };
}

const STABLE_REPEATS = { choices: {}, opened: {} };

/** Simulates one full Home screen render (matching src/app/(tabs)/index.tsx + Accounts + FreeRow + Budgets + GoodToKnow + Question). */
function simulateHomeRender(l, now, useWorldFn = false) {
  const getL = () => (useWorldFn ? { ...world(), ...STABLE_REPEATS } : { ...l });
  const found = homeCards(getL(), now);
  const known = knownOf(getL(), now);
  const pace = paceOf(l.categories, l.spends, now);
  // Accounts component + FreeRow component each call useAccounts -> moneyNow
  const acc1 = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  const acc2 = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  // Budgets component calls categoryState for each category
  const cats = l.categories.map((c) => categoryState(c, l.spends, now));
  // GoodToKnow calls goalKnown
  const gk = goalKnown(l, now);
  // useHomeQuestion calls homeQuestion
  const q = homeQuestion(l, emptyBook, now, { urgent: (found.lead?.score ?? 0) >= 88 });
  return { found, known, pace, acc1, acc2, cats, gk, q };
}

function simulateCalendar(l, now) {
  const due = running(l.spends, now, l.choices);
  const days = daysOf({ spends: l.spends, skips: l.skips, due }, now);
  const usual = usualDay(l.spends, now);
  const costly = costlyDay(l.spends, now);
  const where = splitOf(l.spends, l.categories, now);
  return { days, usual, costly, where };
}

function simulateWhere(l, now) {
  const rows = splitOf(l.spends, l.categories, now);
  const apart = apartOf(l.spends, now);
  return { rows, apart };
}

// Parity snapshot across all 6 simulated people so we can verify bit-for-bit identical outputs before/after!
function buildParitySnapshot() {
  const snap = {};
  const at = new Date('2026-12-26T20:15:00');
  for (const p of simPeople) {
    const rawSpends = p.inbox.flatMap((m) => spendFromMessage(m) ?? []);
    const merged = mergeSpends([], rawSpends).ledger;
    const spends = monthlyLoans(merged);
    const told = remember([], p.inbox.flatMap(toldBy));
    const l = {
      categories: seedCategories,
      spends,
      skips: seedSkips.map((k, i) => ({ ...k, id: `sk-${i}`, at: shiftIso(k.at, 30) })),
      wishes: [],
      goal: { ...seedGoal, startedOn: '2026-10-01' },
      joinedOn: '2026-09-28',
      profile: { ...seedProfile, lang: p.lang, monthlyPay: p.pay ?? 50000, rent: p.rent },
      told,
      choices: {},
      quiet: [],
      log: [],
      said: {},
      demo: false,
    };
    snap[p.who] = {
      upcoming: upcoming(l.spends, at),
      running: running(l.spends, at, l.choices),
      accounts: accountsNow(l.told, l.spends, at),
      money: moneyNow(l, at, l.choices),
      month: monthState(l.categories, l.spends, at),
      cats: l.categories.map((c) => dayTotals(c, l.spends, at)),
      cum: cumulative(l.categories, l.spends, at),
      pace: paceOf(l.categories, l.spends, at),
      days: daysOf({ spends: l.spends, skips: l.skips, due: running(l.spends, at, l.choices) }, at),
      usual: usualDay(l.spends, at),
      costly: costlyDay(l.spends, at),
      traits: learn(l.spends, l.skips, l.categories, l.profile.lang),
      nowCards: nowCards(l, at),
      homeCards: homeCards(l, at),
      known: knownOf(l, at),
      insights: insightsOf(l, at),
      nudges: planNudges(l, at, []),
      nudgeNow: nudgeForNow(l, at),
      question: homeQuestion(l, emptyBook, at, { urgent: false }),
      widget: widgetOn({ ...l, demo: false }, [], at),
    };
  }
  return JSON.stringify(snap);
}

if (mode === 'check-parity') {
  const h = {
    repeats: await import('../src/core/repeats.ts?head=1'),
    accounts: await import('../src/core/accounts.ts?head=1'),
    moneyNow: await import('../src/core/moneyNow.ts?head=1'),
    money: await import('../src/core/money.ts?head=1'),
    pace: await import('../src/core/pace.ts?head=1'),
    days: await import('../src/core/days.ts?head=1'),
    heat: await import('../src/core/heat.ts?head=1'),
    traits: await import('../src/brain/traits.ts?head=1'),
    now: await import('../src/brain/now.ts?head=1'),
    know: await import('../src/brain/know.ts?head=1'),
    insights: await import('../src/brain/insights/index.ts?head=1'),
    plan: await import('../src/nudges/plan.ts?head=1'),
    question: await import('../src/brain/question.ts?head=1'),
    widget: await import('../src/guard/widget.ts?head=1'),
  };

  const at = new Date('2026-12-26T20:15:00');
  const dates = [at, new Date('2027-01-02T10:00:00'), new Date('2026-12-27T08:30:00')];
  let diffs = 0;
  let checks = 0;
  for (const p of simPeople) {
    const rawSpends = p.inbox.flatMap((m) => spendFromMessage(m) ?? []);
    const merged = mergeSpends([], rawSpends).ledger;
    const spends = monthlyLoans(merged);
    const told = remember([], p.inbox.flatMap(toldBy));
    const l = {
      categories: seedCategories, spends,
      skips: seedSkips.map((k, i) => ({ ...k, id: `sk-${i}`, at: shiftIso(k.at, 30) })),
      wishes: [], goal: { ...seedGoal, startedOn: '2026-10-01' }, joinedOn: '2026-09-28',
      profile: { ...seedProfile, lang: p.lang, monthlyPay: p.pay ?? 50000, rent: p.rent },
      told, choices: {}, quiet: [], log: [], said: {}, demo: false,
    };
    for (const d of dates) {
      const pairs = [
        ['upcoming', h.repeats.upcoming(l.spends, d), upcoming(l.spends, d)],
        ['running', h.repeats.running(l.spends, d, l.choices), running(l.spends, d, l.choices)],
        ['accountsNow', h.accounts.accountsNow(l.told, l.spends, d), accountsNow(l.told, l.spends, d)],
        ['moneyNow', h.moneyNow.moneyNow(l, d, l.choices), moneyNow(l, d, l.choices)],
        ['monthState', h.money.monthState(l.categories, l.spends, d), monthState(l.categories, l.spends, d)],
        ['dayTotals', l.categories.map((c) => h.money.dayTotals(c, l.spends, d)), l.categories.map((c) => dayTotals(c, l.spends, d))],
        ['cumulative', h.money.cumulative(l.categories, l.spends, d), cumulative(l.categories, l.spends, d)],
        ['paceOf', h.pace.paceOf(l.categories, l.spends, d), paceOf(l.categories, l.spends, d)],
        ['daysOf', h.days.daysOf({ spends: l.spends, skips: l.skips, due: h.repeats.running(l.spends, d, l.choices) }, d), daysOf({ spends: l.spends, skips: l.skips, due: running(l.spends, d, l.choices) }, d)],
        ['usualDay', h.heat.usualDay(l.spends, d), usualDay(l.spends, d)],
        ['costlyDay', h.heat.costlyDay(l.spends, d), costlyDay(l.spends, d)],
        ['learn', h.traits.learn(l.spends, l.skips, l.categories, l.profile.lang), learn(l.spends, l.skips, l.categories, l.profile.lang)],
        ['nowCards', h.now.nowCards(l, d), nowCards(l, d)],
        ['homeCards', h.now.homeCards(l, d), homeCards(l, d)],
        ['knownOf', h.know.knownOf(l, d), knownOf(l, d)],
        ['insightsOf', h.insights.insightsOf(l, d), insightsOf(l, d)],
        ['planNudges', h.plan.planNudges(l, d, []), planNudges(l, d, [])],
        ['nudgeForNow', h.plan.nudgeForNow(l, d), nudgeForNow(l, d)],
        ['homeQuestion', h.question.homeQuestion(l, emptyBook, d, { urgent: false }), homeQuestion(l, emptyBook, d, { urgent: false })],
        ['widgetOn', h.widget.widgetOn({ ...l, demo: false }, [], d), widgetOn({ ...l, demo: false }, [], d)],
      ];
      for (const [name, beforeVal, afterVal] of pairs) {
        checks++;
        const a = JSON.stringify(beforeVal);
        const b = JSON.stringify(afterVal);
        if (a !== b) {
          diffs++;
          console.error(`DIFF in ${p.who} @ ${d.toISOString()} -> ${name}`);
          console.error('  HEAD :', a.slice(0, 300));
          console.error('  AFTER:', b.slice(0, 300));
        }
      }
    }
  }
  if (diffs) {
    console.error(`FAILED: ${diffs} parity mismatches out of ${checks} checks`);
    process.exit(1);
  }
  console.log(`PARITY OK: ${checks}/${checks} checks 100% bit-for-bit identical across all ${simPeople.length} simulated people × ${dates.length} timestamps.`);
  process.exit(0);
}

// Start background subscribers like index.ts does
startGuardSync();
startMessages();
startNudges();

const RUNS = 7;

for (const size of [1500, 5000]) {
  console.log(`\n==================== LEDGER SIZE: ${size} PAYMENTS ====================`);
  const data = buildLedger(size);
  const { now } = data;

  // 1. Cold upcoming() on a fresh spends array
  const coldUpcomingMs = benchMedian(RUNS, () => {
    upcoming(data.spends.slice(), now);
  });

  // 2. Warm upcoming() on the same spends array
  const warmSpends = data.spends.slice();
  upcoming(warmSpends, now);
  const warmUpcomingMs = benchMedian(RUNS, () => {
    upcoming(warmSpends, now);
  });

  // 3. Cold accountsNow() and warm accountsNow()
  const coldAccountsMs = benchMedian(RUNS, () => {
    accountsNow(data.told.slice(), data.spends.slice(), now);
  });
  const warmAccountsMs = benchMedian(RUNS, () => {
    accountsNow(data.told, warmSpends, now);
  });

  // 4. Cold & warm insightsOf()
  const coldInsightsMs = benchMedian(RUNS, () => {
    insightsOf(makeLedgerObj(data, true), now);
  });
  const warmL = makeLedgerObj(data, false);
  insightsOf(warmL, now);
  const warmInsightsSameObjMs = benchMedian(RUNS, () => {
    insightsOf(warmL, now);
  });
  const warmInsightsNewObjMs = benchMedian(RUNS, () => {
    insightsOf({ ...warmL }, now);
  });

  // 5. Cold & warm traits learn()
  const traitsMs = benchMedian(RUNS, () => {
    learn(data.spends, data.skips, data.categories, data.profile.lang);
  });

  // 6. Full Home render (cold = fresh spends array as on app open; warm = same spends array with new world() object)
  const homeColdMs = benchMedian(RUNS, () => {
    simulateHomeRender(makeLedgerObj(data, true), now);
  });
  // Load into real stores to test world() + real subscribers
  useStore.setState({
    ready: true, demo: false, joinedOn: '2026-09-28',
    profile: data.profile, categories: data.categories, goal: data.goal,
    spends: data.spends, told: data.told, skips: data.skips, wishes: [],
    forgotten: [], nudges: true, nudgeLog: [], readMessages: true,
    messagesReadAt: now.getTime() - 3600_000, readBy: READER,
  });
  await new Promise((r) => setTimeout(r, 50));

  const homeWarmWorldMs = benchMedian(RUNS, () => {
    simulateHomeRender(world(), now, true);
  });

  // 7. Store open / hydration (JSON.parse + restore)
  const serialized = disk.get('spendiq') ?? JSON.stringify({ state: useStore.getState(), version: 1 });
  const hydrateMs = benchMedian(RUNS, () => {
    const parsed = JSON.parse(serialized);
    // Access parsed to prevent dead-code elimination
    if (!parsed.state.spends.length) throw new Error('empty');
  });

  // 8. Adding one payment (buy + synchronous subscribers + guard sync + Home re-render)
  let addWrites = 0;
  let addWritesByKey = {};
  let addedId = '';
  const addPaymentMs = await benchMedianAsync(
    RUNS,
    async (i) => {
      addedId = useStore.getState().buy({ item: `Milk ${i}`, amount: 120 + i, categoryId: 'groceries' });
      simulateHomeRender(world(), now, true);
      await guardSaved();
    },
    async () => {
      useStore.setState({ spends: data.spends.slice(), told: data.told });
      await guardSaved();
      await new Promise((r) => setTimeout(r, 10));
      resetCounters();
    },
    async (i) => {
      await new Promise((r) => setTimeout(r, 10));
      if (i === RUNS - 1) {
        addWrites = counters.diskWrites;
        addWritesByKey = { ...counters.diskWritesByKey };
      }
      useStore.getState().takeBack('buy', addedId);
    },
  );

  // 9. Importing 100 new texts (importMessages + subscribers + guard sync)
  let importWrites = 0;
  let importWritesByKey = {};
  let importGuardCfg = 0;
  const import100Ms = await benchMedianAsync(
    RUNS,
    async () => {
      mockInbox = data.freshTexts;
      await importMessages(useStore.getState, async (since) => mockInbox.filter((m) => m.at > since), now.getTime() + 2_000_000);
      await guardSaved();
    },
    async () => {
      useStore.setState({
        spends: data.spends.slice(),
        told: data.told.slice(),
        messagesReadAt: now.getTime() - 3600_000,
        readBy: READER,
      });
      await guardSaved();
      await new Promise((r) => setTimeout(r, 10));
      resetCounters();
    },
    async (i) => {
      await new Promise((r) => setTimeout(r, 10));
      if (i === RUNS - 1) {
        importWrites = counters.diskWrites;
        importWritesByKey = { ...counters.diskWritesByKey };
        importGuardCfg = counters.guardConfigures;
      }
    },
  );

  // 10. planNudges() standalone (7 days ahead)
  const planNudgesColdMs = benchMedian(RUNS, () => {
    planNudges(makeLedgerObj(data, true), now, []);
  });
  const planNudgesWarmMs = benchMedian(RUNS, () => {
    planNudges(warmL, now, []);
  });

  // 11. Guard sync (35 days of pill + widget)
  const widget35Ms = benchMedian(RUNS, () => {
    const ledger = { categories: data.categories, spends: data.spends, skips: data.skips, goal: data.goal, profile: data.profile, demo: false };
    for (let i = 0; i < 35; i++) {
      widgetOn(ledger, [], new Date(now.getFullYear(), now.getMonth(), now.getDate() + i));
    }
  });

  // 12. One hourly read (checkMessages + 3 mail batches + guard sync + nudges)
  let hourlyWrites = 0;
  let hourlyGuardCfg = 0;
  const hourlyMs = await benchMedianAsync(
    5,
    async () => {
      mockInbox = data.freshTexts.slice(0, 20);
      await checkMessages();
      // Simulate 3 batches of 10 bank emails (as readMail delivers)
      for (let b = 0; b < 3; b++) {
        importMail(useStore.getState(), data.freshTexts.slice(20 + b * 10, 30 + b * 10));
      }
      await guardSaved();
      planNudges(world(), now, []);
    },
    async () => {
      useStore.setState({
        spends: data.spends.slice(),
        told: data.told.slice(),
        messagesReadAt: now.getTime() - 3600_000,
        readBy: READER,
      });
      await guardSaved();
      await new Promise((r) => setTimeout(r, 10));
      resetCounters();
    },
    async (i) => {
      await new Promise((r) => setTimeout(r, 10));
      if (i === 4) {
        hourlyWrites = counters.diskWrites;
        hourlyGuardCfg = counters.guardConfigures;
      }
    },
  );

  // 13. Calendar screen (cold & warm)
  const calColdMs = benchMedian(RUNS, () => {
    simulateCalendar(makeLedgerObj(data, true), now);
  });
  const calWarmMs = benchMedian(RUNS, () => {
    simulateCalendar(warmL, now);
  });

  // 14. "Where it went" screen
  const whereMs = benchMedian(RUNS, () => {
    simulateWhere(warmL, now);
  });

  const fmt = (n) => `${n.toFixed(2)} ms`;
  console.log(`JSON.parse store (${(serialized.length / 1024).toFixed(0)} KB):  ${fmt(hydrateMs)}`);
  console.log(`upcoming() cold / warm:            ${fmt(coldUpcomingMs)} / ${fmt(warmUpcomingMs)}`);
  console.log(`accountsNow() cold / warm:         ${fmt(coldAccountsMs)} / ${fmt(warmAccountsMs)}`);
  console.log(`insightsOf() cold / warm(same/new):${fmt(coldInsightsMs)} / ${fmt(warmInsightsSameObjMs)} / ${fmt(warmInsightsNewObjMs)}`);
  console.log(`learn() traits:                    ${fmt(traitsMs)}`);
  console.log(`Home render cold / warm(world):    ${fmt(homeColdMs)} / ${fmt(homeWarmWorldMs)}`);
  console.log(`Add 1 payment + Home re-render:    ${fmt(addPaymentMs)}  (disk writes: ${addWrites} ${JSON.stringify(addWritesByKey)})`);
  console.log(`Import 100 texts:                  ${fmt(import100Ms)}  (disk writes: ${importWrites} ${JSON.stringify(importWritesByKey)}, guard.cfg: ${importGuardCfg})`);
  console.log(`planNudges() cold / warm:          ${fmt(planNudgesColdMs)} / ${fmt(planNudgesWarmMs)}`);
  console.log(`widgetOn() x 35 days:              ${fmt(widget35Ms)}`);
  console.log(`Hourly read (SMS+3 mail+sync+ndg): ${fmt(hourlyMs)}  (disk writes: ${hourlyWrites}, guard.cfg: ${hourlyGuardCfg})`);
  console.log(`Calendar cold / warm:              ${fmt(calColdMs)} / ${fmt(calWarmMs)}`);
  console.log(`Where it went:                     ${fmt(whereMs)}`);
}

// Force clean exit (debounce timers in nudges/store may be armed)
process.exit(0);
