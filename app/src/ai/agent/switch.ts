/**
 * One switch for the check of what amounts mean, and for everything that goes with it: proof for every amount in the phone's own
 * sentences, honest rounding and the plain sentence at the end. Off, an answer is checked as it was on 29 December 2026.
 * `EXPO_PUBLIC_MEANING=off` turns it off for a published copy, and `meaning.on` for one that is running.
 */
export const meaning: { on: boolean } = { on: process.env.EXPO_PUBLIC_MEANING !== 'off' };
