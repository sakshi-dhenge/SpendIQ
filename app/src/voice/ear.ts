/** Knows from loudness alone when someone has finished talking. Only the card over another app needs it: elsewhere they tap when they are done. */
/**
 * How long a silence ends a turn. Between two clauses people mostly stop for less than half a second, so 700 ms is past that
 * and still feels like an answer at once. Two things make it wait longer. After only a word or two, they are probably
 * remembering the price: "biryani… five hundred". And somebody who already stopped for longer and went on will do it again.
 */
const QUIET_MS = 700;
const FEW_WORDS_MS = 1200;
const QUIET_AFTER_FEW_MS = 1300;
const MOST_QUIET_MS = 1500;
const GIVE_UP_MS = 7000;
const LONGEST_MS = 20_000;
/** Shorter than this is a tap or a cough. */
const ENOUGH_VOICE_MS = 250;

export type Heard = 'more' | 'done' | 'nothing';

export function createEar() {
  let room = -45;
  let peak = -60;
  let voiced = 0;
  let last = 0;
  let before = 0;
  let longest = 0;
  return {
    /** `db` is loudness in dBFS, 0 being the loudest. `ms` is time since the recording began. */
    hear(db: number, ms: number): Heard {
      // The room's own noise is the quietest it has been lately. It may rise slowly, for a fan or a passing bus.
      room = Math.min(-35, Math.max(-60, Math.min(room + 0.05, db)));
      peak = Math.max(peak - 0.05, db);
      if (db > Math.max(room + 10, peak - 18, -50)) {
        if (voiced) longest = Math.max(longest, before - last);
        voiced += ms - before;
        last = ms;
      }
      before = ms;
      if (ms >= LONGEST_MS) return voiced >= ENOUGH_VOICE_MS ? 'done' : 'nothing';
      if (voiced >= ENOUGH_VOICE_MS) return ms - last >= Math.min(MOST_QUIET_MS, Math.max(voiced < FEW_WORDS_MS ? QUIET_AFTER_FEW_MS : QUIET_MS, longest * 1.5)) ? 'done' : 'more';
      return ms >= GIVE_UP_MS ? 'nothing' : 'more';
    },
  };
}

/** Loudness as a bar height between 0 and 1. */
export const barOf = (db: number) => Math.min(1, Math.max(0, (db + 52) / 42)) ** 1.3;
