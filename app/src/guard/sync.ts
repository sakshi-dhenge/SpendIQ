import { AppState } from 'react-native';
import { WATCHABLE, categoryForApp } from '../core/apps.ts';
import { guessed } from '../core/budgets.ts';
import { dayKey, dayTotals } from '../core/money.ts';
import { nudgeFor } from '../moment/nudge.ts';
import { partAt, pillFor } from '../moment/pillData.ts';
import { useDid, world } from '../state/did.ts';
import { now, useStore } from '../state/store.ts';
import { guard } from './index';
import { widgetOn } from './widget.ts';

/** Enough to cross into next month if the app isn't opened. */
const DAYS_AHEAD = 35;

let cached: { inputs: unknown[]; write: Promise<void> } | undefined;

/** The widget and pill share the same local calendar, even while JavaScript is asleep. */
function sync(resumed = false) {
  if (!useStore.persist.hasHydrated()) return;
  const ledger = useStore.getState();
  const { categories, spends, profile, ready, demo, demoClock, skips, goal, told, pause } = ledger;
  const { quiet } = useDid.getState();
  const android = guard.platform === 'android';
  const t = now();
  const phone = new Date();
  const from = new Date(phone.getFullYear(), phone.getMonth(), phone.getDate()).getTime();
  const inputs = [from, dayKey(t), ready, demo, demoClock, categories, spends, profile, skips, goal, told, pause, quiet];
  const previous = cached;
  if (previous && inputs.every((v, i) => v === previous.inputs[i])) {
    if (ready && resumed) checkPermissions(previous.write);
    return;
  }
  const known = ready && !guessed(ledger);
  const all = world();
  const ahead = <T>(make: (day: Date) => T) => {
    const first = make(t);
    // The sample month stands still while the phone's date moves on.
    return Array.from({ length: DAYS_AHEAD }, (_, i) => demo || !i ? first : make(new Date(t.getFullYear(), t.getMonth(), t.getDate() + i)));
  };
  const write = guard.configure({
    watched: (known ? profile.watchedApps : []).map((pkg) => {
      const app = WATCHABLE.find((a) => a.pkg === pkg);
      return { pkg, categoryId: categoryForApp(pkg), here: app && partAt(app, spends, t) };
    }),
    from,
    hereTill: demo ? from + DAYS_AHEAD * 86_400_000 : new Date(t.getFullYear(), t.getMonth() + 1, 1).getTime(),
    days: ready ? ahead((day) => Object.fromEntries(categories.map((k) => {
      const { month, today } = dayTotals(k, spends, day);
      return [k.id, { ...pillFor(k, month, today), nudge: known ? nudgeFor(all, k, day) : undefined }];
    }))) : [],
    widget: android && known ? ahead((day) => widgetOn(ledger, day)) : undefined,
    collapseAfter: 4000,
    pause,
  });
  cached = { inputs, write };
  if (ready) checkPermissions(write);
  else void write.catch(() => console.warn('Could not clear the budget'));
}

/** Without Live Updates or our own bubble, an ordinary notification still carries the amount. */
export const canShow = (p: Awaited<ReturnType<typeof guard.permissions>>) =>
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

/** Ends when the widget and the pill have the numbers they were last given. */
export const guardSaved = async () => {
  if (scheduled) flush();
  await cached?.write.catch(() => {});
};

let started = false;
let scheduled = false;
let pendingResumed = false;

function flush() {
  scheduled = false;
  const resumed = pendingResumed;
  pendingResumed = false;
  sync(resumed);
}

/** Coalesces multiple synchronous store updates in the same turn into one pill + widget rebuild. */
function syncSoon(resumed = false) {
  if (resumed) pendingResumed = true;
  if (scheduled) return;
  scheduled = true;
  queueMicrotask(() => { if (scheduled) flush(); });
}

/** Starts once, from whichever React root runs first: a purchase made in the card must reach the next pill too. */
export function startGuardSync() {
  if (started || guard.platform === 'web') return;
  started = true;
  useStore.persist.onFinishHydration(() => syncSoon());
  syncSoon();
  useStore.subscribe(() => syncSoon());
  useDid.subscribe(() => syncSoon());
  AppState.addEventListener('change', (s) => s === 'active' && syncSoon(true));
}
