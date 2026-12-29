/**
 * One switch for the check of what amounts mean, and for everything that goes with it: proof for every amount, honest rounding, the
 * plain sentence at the end and the longer wait for a repair. Off, an answer is checked as it was on 29 December 2026.
 * `EXPO_PUBLIC_MEANING=off` turns it off for a published copy, and `meaning.on` for one that is running.
 */
export const meaning = { on: process.env.EXPO_PUBLIC_MEANING !== 'off' };
