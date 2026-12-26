import { rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';

type Line = { title: string; body: string };

/**
 * Every word a nudge or its settings can say. `today` lines quote amounts. `later` lines are planned days
 * ahead, so they stay true whether the person spends nothing or something before then.
 */
export type NudgeCopy = {
  debit: (merchant: string, amount: number) => Line;
  wish: (item: string, amount: number, goal: string) => Line;
  today: {
    left: (cat: string, left: number) => string;
    used: (cat: string) => string;
    over: (cat: string, by: number) => string;
    skipTonight: (perDay: number) => string;
    lastNight: string;
    weekend: (perDay: number) => string;
    room: string;
    cover: (from: string, amount: number) => string;
  };
  later: { tight: (cat: string) => string; used: (cat: string) => string; over: (cat: string) => string; body: string };
  channel: string;
  settings: { title: string; on: string; off: string; blocked: string; show: string; showNote: string; coming: string; nothing: string; close: string };
};

const en: NudgeCopy = {
  debit: (merchant, amount) => ({ title: `${merchant} takes ${rupees(amount)} tomorrow`, body: 'Still using it? There is time to stop it in your UPI or card app.' }),
  wish: (item, amount, goal) => ({ title: `Still want the ${item.toLowerCase()}?`, body: `You gave it 24 hours. If the urge has passed, that’s ${rupees(amount)} for ${goal}.` }),
  today: {
    left: (cat, left) => `${rupees(left)} for ${cat.toLowerCase()} till the month ends`,
    used: (cat) => `${cat} is used up for this month`,
    over: (cat, by) => `${cat} is ${rupees(by)} over`,
    skipTonight: (perDay) => `You often order after 8. Skipping tonight leaves ${rupees(perDay)} a day from tomorrow.`,
    lastNight: 'You often order after 8. Skip tonight and you finish the month inside it.',
    weekend: (perDay) => `You shop mostly at weekends. That’s about ${rupees(perDay)} a day.`,
    room: 'Ask me before the next one and we’ll look for room.',
    cover: (from, amount) => `${from} has room. Moving ${rupees(amount)} keeps your month on plan.`,
  },
  later: {
    tight: (cat) => `${cat} is tight till the month ends`,
    used: (cat) => `${cat} is used up for this month`,
    over: (cat) => `${cat} is over for this month`,
    body: 'See where it stands before you buy.',
  },
  channel: 'Nudges',
  settings: {
    title: 'Nudges',
    on: 'One a day at most, when it helps',
    off: 'Off. I’ll stay quiet.',
    blocked: 'Your phone is blocking these. Tap to allow.',
    show: 'Show me a nudge',
    showNote: 'Arrives in about 5 seconds',
    coming: 'On its way',
    nothing: 'Nothing worth saying today, so I’d stay quiet',
    close: 'Dismiss',
  },
};

/** Add 'hi-IN' and 'mr-IN' here. Until then everyone gets English. */
const COPY: Partial<Record<Lang, NudgeCopy>> = { 'en-IN': en };
export const nudgeCopy = (lang: Lang): NudgeCopy => COPY[lang] ?? en;
