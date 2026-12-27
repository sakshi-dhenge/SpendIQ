import { AppState } from 'react-native';
import { categoryForApp } from '../core/apps.ts';
import { guessed } from '../core/budgets.ts';
import { dayKey, dayTotals } from '../core/money.ts';
import { pillFor } from '../moment/pillData.ts';
import { now, useStore } from '../state/store.ts';
import { guard } from './index';

/** Enough to cross into next month if the app isn't opened. After that the last day is reused. */
const DAYS_AHEAD = 35;

type Inputs = Pick<ReturnType<typeof useStore.getState>, 'categories' | 'spends' | 'profile' | 'demo'>;
let cached: (Inputs & { from: number; day: string; write: Promise<void> }) | undefined;

/** Hands the native pill a fresh copy of what to show, because it draws while JavaScript is asleep. */
function sync() {
  const { categories, spends, profile, ready, demo } = useStore.getState();
  if (!ready) { cached = undefined; return; }
  const t = now();
  const today = new Date();
  const from = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const day = dayKey(t);
  if (cached && cached.from === from && cached.day === day && cached.demo === demo &&
      cached.categories === categories && cached.spends === spends && cached.profile === profile) {
    return checkPermissions(cached.write);
  }
  const pillsOn = (i: number) => {
    const day = i === 0 ? t : new Date(t.getFullYear(), t.getMonth(), t.getDate() + i);
    return Object.fromEntries(categories.map((k) => {
      const { month, today } = dayTotals(k, spends, day);
      return [k.id, pillFor(k, month, today, profile.lang)];
    }));
  };
  const first = pillsOn(0);
  const write = guard.configure({
    // With no salary and no payments the limits are our guess, and no amount is better than an invented one.
    watched: (guessed({ demo, profile, spends, categories }) ? [] : profile.watchedApps).map((pkg) => ({ pkg, categoryId: categoryForApp(pkg) })),
    from,
    // The sample month stands still, but the phone's own date moves on: with one day only, the amount would vanish at midnight.
    days: Array.from({ length: DAYS_AHEAD }, (_, i) => (demo || !i ? first : pillsOn(i))),
    collapseAfter: 4000,
  });
  cached = { categories, spends, profile, demo, from, day, write };
  checkPermissions(write);
}

/** Without Live Updates or our own bubble, an ordinary notification still carries the amount. */
const canShow = (p: Awaited<ReturnType<typeof guard.permissions>>) =>
  p.usage === 'granted' && (p.live === 'granted' || p.overlay === 'granted' || (p.live !== 'unavailable' && p.notifications === 'granted'));

function checkPermissions(write: Promise<void>) {
  void write.then(async () => {
    const p = await guard.permissions();
    if (canShow(p) && !(await guard.isRunning())) await guard.start();
  }).catch((e: unknown) => {
    if (cached?.write === write) cached = undefined;
    console.warn('Budget bubble could not start', e);
  });
}

let started = false;

/** Starts once, from whichever React root runs first: a purchase made in the card must reach the next pill too. */
export function startGuardSync() {
  if (started || guard.platform === 'web') return;
  started = true;
  useStore.persist.onFinishHydration(sync);
  if (useStore.persist.hasHydrated()) sync();
  useStore.subscribe((a, b) => {
    if (a.spends !== b.spends || a.categories !== b.categories || a.profile !== b.profile || a.ready !== b.ready || a.demo !== b.demo || a.demoClock !== b.demoClock) sync();
  });
  AppState.addEventListener('change', (s) => s === 'active' && sync());
}
