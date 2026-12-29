import { startJobs } from './features/jobCheck';
import { startMail } from './state/mail';

/** Web skips Android-only background tasks, SMS readers, and the native overlay root. */
export function boot() {
  startMail();
  startJobs();
}
