/**
 * One switch for the check of what amounts mean, and for everything that goes with it: proof for every amount, honest rounding, the
 * plain sentence at the end and the longer wait for a repair. Off, an answer is checked as it was on 29 December 2026.
 * `EXPO_PUBLIC_MEANING=off` turns it off for a published copy, and `meaning.on` for one that is running.
 * `handles` gives the model names for the figures, and refuses an amount of theirs that it writes itself. It waits for the server's
 * prompt to speak of them: `EXPO_PUBLIC_HANDLES=on`. A handle that comes anyway is always filled in.
 */
export const meaning = { on: process.env.EXPO_PUBLIC_MEANING !== 'off', handles: process.env.EXPO_PUBLIC_HANDLES === 'on' };
