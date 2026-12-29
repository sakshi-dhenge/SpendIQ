/** One step of letting words out. About twenty steps a second read as flowing and cost next to nothing. */
export const NEXT_MS = 45;
/** Within this many steps everything that has arrived is out, so a long burst never falls behind their voice. */
const STEPS = 8;

/** How many words are out after the next step, when `now` of `all` are. */
export const caughtUp = (now: number, all: number) => Math.min(all, now + Math.max(1, Math.ceil((all - now) / STEPS)));
