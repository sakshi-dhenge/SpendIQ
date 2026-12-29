import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAbout } from '../state/about.ts';
import { useAI } from '../state/ai.ts';
import { useDid } from '../state/did.ts';
import { useJobs } from '../state/jobs.ts';
import { useMail } from '../state/mail.ts';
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
  return ready && !demo && (readMessages || useMail.getState().inboxes.some((x) => !x.lapsed));
}

async function readTexts() {
  // The notifications and the widget are made from all of these. Payday is in `useAbout`, and shops are sorted only when `useAI` is on.
  await Promise.all([useStore, useAbout, useAI, useMail, usePlaces, useDid, useJobs, useRepeatChoices].map(loaded));
  if (!hasSource()) return false;
  // The app's pages start this, and none is open now.
  startGuardSync();
  await checkMessages().catch(() => console.warn('Bank messages could not be checked'));
  return true;
}

/** A text came soon after they were in a shop or a payment app. `messages.ts` says what it did to the month. */
export async function readPaid(limit = 20_000) {
  await Promise.race([readTexts().then(guardSaved), rest(limit)]);
}

async function readBoth(planning: number) {
  if (!(await readTexts())) return;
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
