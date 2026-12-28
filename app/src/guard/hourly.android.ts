import { registerTaskAsync, unregisterTaskAsync } from 'expo-background-task';
import { defineTask } from 'expo-task-manager';
import { useMail } from '../state/mail.ts';
import { useStore } from '../state/store.ts';
import { hasSource, readWhileClosed } from './whileClosed.ts';

const TASK = 'spendiq-hourly';
const EVERY_MINUTES = 60;

// While the app is closed, the phone runs only the top level of these files, so the task is defined here.
defineTask(TASK, () => readWhileClosed());

let asked: boolean | undefined;
let queue = Promise.resolve();

/** Asks the phone for an hourly reading while there is something to read, and takes it back as soon as there isn't. */
export function startHourly() {
  const check = () => {
    if (!useStore.persist.hasHydrated() || !useMail.persist.hasHydrated()) return;
    const on = hasSource();
    if (on === asked) return;
    asked = on;
    queue = queue.then(() => (on ? registerTaskAsync(TASK, { minimumInterval: EVERY_MINUTES }) : unregisterTaskAsync(TASK)))
      .catch(() => { asked = undefined; console.warn('The hourly reading could not be changed'); });
  };
  useStore.persist.onFinishHydration(check);
  useMail.persist.onFinishHydration(check);
  useStore.subscribe(check);
  useMail.subscribe(check);
  check();
}
