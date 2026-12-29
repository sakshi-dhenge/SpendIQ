import { AppState } from 'react-native';
import { WATCHABLE, categoryForApp } from '../core/apps.ts';
import { guessed } from '../core/budgets.ts';
import { dayKey, dayTotals } from '../core/money.ts';
import { partAt, pillFor } from '../moment/pillData.ts';
import { useNotes } from '../state/notes.ts';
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
  const { categories, spends, profile, ready, demo, demoClock, skips, goal } = ledger;
  const android = guard.platform === 'android';
  const { notes } = useNotes.getState();
  const t = now();
  const phone = new Date();
  const from = new Date(phone.getFullYear(), phone.getMonth(), phone.getDate()).getTime();
  const inputs = [from, dayKey(t), ready, demo, demoClock, categories, spends, profile, skips, goal, notes];
  const previous = cached;
  if (previous && inputs.every((v, i) => v === previous.inputs[i])) {
    if (ready && resumed) checkPermissions(previous.write);
    return;
  }
  const known = ready && !guessed(ledger);
  const ahead = <T>(make: (day: Date) => T) => {
    const first = make(t);
    // The sample month stands still while the phone's date moves on.
    return Array.from({ length: DAYS_AHEAD }, (_, i) => demo || !i ? first : make(new Date(t.getFullYear(), t.getMonth(), t.getDate() + i)));
  };
  const write = guard.configure({
    watched: (known ? profile.watchedApps : []).map((pkg) => {
      const app = WATCHABLE.find((a) => a.pkg === pkg);
      return { pkg, categoryId: categoryForApp(pkg), here: app && partAt(app, spends, t, profile.lang) };
    }),
    from,
    hereTill: demo ? from + DAYS_AHEAD * 86_400_000 : new Date(t.getFullYear(), t.getMonth() + 1, 1).getTime(),
    days: ready ? ahead((day) => Object.fromEntries(categories.map((k) => {
      const { month, today } = dayTotals(k, spends, day);
      return [k.id, pillFor(k, month, today, profile.lang)];
    }))) : [],
    widget: android && known ? ahead((day) => widgetOn(ledger, notes, day)) : undefined,
    collapseAfter: 4000,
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
  if (guard.platform === 'android') useNotes.subscribe((a, b) => { if (a.notes !== b.notes) syncSoon(); });
  useStore.subscribe(() => syncSoon());
  AppState.addEventListener('change', (s) => s === 'active' && syncSoon(true));
}
