import { startMail } from './state/mail';

/** Web skips Android-only background tasks, SMS readers, and the native overlay root; price checks wait until after first paint. */
export function boot() {
  startMail();
  setTimeout(() => {
    void import('./features/jobCheck.ts').then((m) => m.startJobs()).catch(() => {});
  }, 2500);
}
