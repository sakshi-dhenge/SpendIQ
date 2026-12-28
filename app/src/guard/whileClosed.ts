import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDid } from '../state/did.ts';
import { useJobs } from '../state/jobs.ts';
import { useMail } from '../state/mail.ts';
import { useNotes } from '../state/notes.ts';
import { usePlaces } from '../state/places.ts';
import { useRepeatChoices } from '../state/repeats.ts';
import { useStore } from '../state/store.ts';
import { checkMessages } from './messages.ts';
import { guardSaved, startGuardSync } from './sync.ts';

/** Android stops a run after ten minutes. Emails are kept a handful at a time, so the next run goes on from there. */
const LIMIT_MS = 4 * 60_000;
/** The notifications are planned a moment after the last change, and the phone needs a moment to take them. */
const PLANNING_MS = 3_000;

const rest = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const loaded = ({ persist }: { persist: { hasHydrated(): boolean; onFinishHydration(done: () => void): unknown } }) =>
  new Promise<void>((done) => { if (persist.hasHydrated()) done(); else persist.onFinishHydration(() => done()); });

/** Whether there is anything to read by itself: their own month, and texts or emails they allowed. */
export function hasSource(): boolean {
  const { ready, demo, readMessages } = useStore.getState();
  const { account, lapsed } = useMail.getState();
  return ready && !demo && (readMessages || (!!account && !lapsed));
}

async function readBoth(planning: number) {
  // The notifications and the widget are made from all of these.
  await Promise.all([useStore, useMail, usePlaces, useNotes, useDid, useJobs, useRepeatChoices].map(loaded));
  if (!hasSource()) return;
  // The app's pages start this, and none is open now.
  startGuardSync();
  await checkMessages().catch(() => console.warn('Bank messages could not be checked'));
  await useMail.getState().read();
  // New shops may still be on their way to a budget.
  if (usePlaces.getState().busy) await new Promise<void>((done) => { const stop = usePlaces.subscribe((p) => { if (!p.busy) { stop(); done(); } }); });
  await rest(planning);
  await guardSaved();
}

/** One reading while the app is closed. The phone may stop the app as soon as this ends, so everything is saved by then. */
export async function readWhileClosed(limit = LIMIT_MS, planning = PLANNING_MS) {
  await Promise.race([readBoth(planning), rest(limit)]);
  // The phone's storage takes one thing at a time, so once this is answered, all that was written before it is kept.
  await AsyncStorage.getItem('spendiq');
}
