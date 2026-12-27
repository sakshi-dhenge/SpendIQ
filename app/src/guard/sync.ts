import { AppState } from 'react-native';
import { categoryForApp } from '../core/apps.ts';
import { categoryState, todayState } from '../core/money.ts';
import { pillFor } from '../moment/pillData.ts';
import { now, useStore } from '../state/store.ts';
import { guard } from './index';

/** Enough to cross into next month if the app isn't opened. After that the last day is reused. */
const DAYS_AHEAD = 35;

/** Hands the native pill a fresh copy of what to show, because it draws while JavaScript is asleep. */
function sync() {
  const { categories, spends, profile, ready, demo } = useStore.getState();
  if (!ready) return;
  const t = now();
  const today = new Date();
  const pillsOn = (i: number) => {
    // The sample month stands still, so every day shows the same amounts.
    const day = demo || i === 0 ? t : new Date(t.getFullYear(), t.getMonth(), t.getDate() + i);
    return Object.fromEntries(categories.map((k) => [k.id, pillFor(k, categoryState(k, spends, day), todayState(k, spends, day), profile.lang)]));
  };
  void guard
    .configure({
      watched: profile.watchedApps.map((pkg) => ({ pkg, categoryId: categoryForApp(pkg) })),
      from: new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime(),
      days: Array.from({ length: demo ? 1 : DAYS_AHEAD }, (_, i) => pillsOn(i)),
      collapseAfter: 4000,
    })
    .then(async () => {
      const p = await guard.permissions();
      if (p.usage === 'granted' && (p.live === 'granted' || p.overlay === 'granted') && !(await guard.isRunning())) await guard.start();
    })
    .catch((e: unknown) => console.warn('Budget bubble could not start', e));
}

let started = false;

/** Starts once, from whichever React root runs first: a purchase made in the card must reach the next pill too. */
export function startGuardSync() {
  if (started || guard.platform === 'web') return;
  started = true;
  useStore.persist.onFinishHydration(sync);
  if (useStore.persist.hasHydrated()) sync();
  useStore.subscribe((a, b) => {
    if (a.spends !== b.spends || a.categories !== b.categories || a.profile !== b.profile || a.ready !== b.ready) sync();
  });
  AppState.addEventListener('change', (s) => s === 'active' && sync());
}
