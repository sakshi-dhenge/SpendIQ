/** Knows when someone has finished talking, from loudness alone, so nobody has to press a button to be heard. */
const QUIET_AFTER_MS = 1500;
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
  return {
    /** `db` is loudness in dBFS, 0 being the loudest. `ms` is time since the recording began. */
    hear(db: number, ms: number): Heard {
      // The room's own noise is the quietest it has been lately. It may rise slowly, for a fan or a passing bus.
      room = Math.min(-35, Math.max(-60, Math.min(room + 0.05, db)));
      peak = Math.max(peak - 0.05, db);
      if (db > Math.max(room + 10, peak - 18, -50)) {
        voiced += ms - before;
        last = ms;
      }
      before = ms;
      if (ms >= LONGEST_MS) return voiced >= ENOUGH_VOICE_MS ? 'done' : 'nothing';
      if (voiced >= ENOUGH_VOICE_MS) return ms - last >= QUIET_AFTER_MS ? 'done' : 'more';
      return ms >= GIVE_UP_MS ? 'nothing' : 'more';
    },
  };
}

/** Loudness as a bar height between 0 and 1. */
export const barOf = (db: number) => Math.min(1, Math.max(0, (db + 52) / 42)) ** 1.3;
