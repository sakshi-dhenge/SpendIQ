import { rupees } from '../core/format.ts';
import type { First } from '../core/langs.ts';

/** Said after a figure that is another one than earlier in the same conversation. The eight later languages have no words for it yet. */
export const changedCopy: Record<First, (was: number, now: number) => string> = {
  'en-IN': (was, now) => `Earlier I said ${rupees(was)}. That no longer holds: it is ${rupees(now)} now.`,
  'hi-IN': (was, now) => `पहले मैंने ${rupees(was)} कहा था। वह अब सही नहीं है, अब ${rupees(now)} है।`,
  'mr-IN': (was, now) => `आधी मी ${rupees(was)} म्हटलं होतं. ते आता बरोबर नाही, आता ${rupees(now)} आहे.`,
};
