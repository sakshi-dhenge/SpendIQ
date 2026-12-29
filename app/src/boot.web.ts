import { startMail } from './state/mail';

/** Web skips Android-only background tasks, SMS readers, and the native overlay root; price checks wait until after first paint. */
export function boot() {
  startMail();
  setTimeout(() => {
    void import('./screens/later.ts').then((m) => { m.startJobs(); void m.startSeen(); }).catch(() => {});
  }, 2500);
}
