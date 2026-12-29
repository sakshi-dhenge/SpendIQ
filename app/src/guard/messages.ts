import { AppState } from 'react-native';
import { create } from 'zustand';
import { importMessages } from '../core/messageImport.ts';
import { dayKey } from '../core/money.ts';
import { paidNudge } from '../moment/nudge.ts';
import { world } from '../state/did.ts';
import '../state/places.ts';
import { useStore } from '../state/store.ts';
import { guard } from './index';

/** What the Add screen says about the last read. Never saved: only the time of the last read is. */
export const useMessageStatus = create<{ reading: boolean; failed: boolean; day: string; added: number }>()(() => ({ reading: false, failed: false, day: '', added: 0 }));

let running: Promise<void> | undefined;
let again = false;

async function read() {
  const { setState } = useMessageStatus;
  setState({ reading: true });
  try {
    const before = new Set(useStore.getState().spends.map((s) => s.id));
    const added = await importMessages(useStore.getState, guard.messagesSince);
    if (added) sayPaid(before);
    const day = dayKey(new Date());
    setState((s) => ({ failed: false, day, added: (s.day === day ? s.added : 0) + (added ?? 0) }));
  } catch {
    // The error is left out on purpose, so nothing from a message can reach the log.
    console.warn('Bank messages could not be read');
    setState({ failed: true });
  } finally {
    setState({ reading: false });
  }
}

/** Says what a payment did, over whatever app they are in now. Inside SpendIQ the page already shows it. */
function sayPaid(before: Set<string>) {
  if (!guard.paid || AppState.currentState === 'active') return;
  const said = paidNudge(world(), useStore.getState().spends.filter((s) => !before.has(s.id)), new Date());
  if (said) void guard.paid(said).catch(() => console.warn('The payment could not be shown'));
}

/** One read at a time. A change during a read asks for one more when `followUp` is set. Ends when all of it is read. */
function readNew(followUp = true): Promise<void> {
  if (followUp && running) again = true;
  running ??= (async () => {
    do { again = false; await read(); } while (again);
    running = undefined;
  })();
  return running;
}

let stopWatching: (() => void) | undefined;
const unwatch = () => {
  stopWatching?.();
  stopWatching = undefined;
};

/** Reads and keeps watching while the person allows it, and stops as soon as they don't. Ends when what is new has been read. */
export async function checkMessages() {
  const wanted = () => { const s = useStore.getState(); return s.ready && !s.demo && s.readMessages; };
  if (!useStore.persist.hasHydrated()) return;
  if (!wanted() || (await guard.permissions()).messages !== 'granted' || !wanted()) return unwatch();
  stopWatching ??= guard.onInboxChanged(() => void readNew(true));
  // If a read is already in flight on startup or resume, await it instead of scanning the inbox twice.
  await readNew(false);
}

let started = false;

export function startMessages() {
  if (started || guard.platform !== 'android') return;
  started = true;
  const check = () => void checkMessages().catch(() => console.warn('Bank messages could not be checked'));
  if (useStore.persist.hasHydrated()) check();
  else useStore.persist.onFinishHydration(check);
  useStore.subscribe((a, b) => {
    if (!useStore.persist.hasHydrated()) return;
    if (a.readMessages !== b.readMessages || a.ready !== b.ready || a.demo !== b.demo) check();
  });
  AppState.addEventListener('change', (s) => s === 'active' && check());
}
