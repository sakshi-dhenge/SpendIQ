import type { Listening } from '../services/types.ts';

type Line = { send(pcm: ArrayBuffer): void; end(): void; cancel(): void };
/** `dropped` means the line didn't hold, so the recording is sent instead. */
export type Taken = { heard: string } | 'nothing' | 'dropped';

/** How long the line may be silent after they are done, when there is nothing on the screen that it still has to confirm. */
const QUIET_MS = 2500;
/**
 * The same while its last words are not confirmed yet. On 29 December 2026 they took 0.6 to 2.3 seconds, and the recording 4.5
 * and a second payment, so a line that is writing is worth waiting for.
 */
const WRITING_MS = 5000;

/** One thing somebody says, written down while they say it. `show` gets the words so far, and `over` is told once. */
export function liveTake(open: (events: Listening) => Line, show: (words: string) => void, over: (t: Taken) => void) {
  let waiting: ArrayBuffer[] | undefined = [];
  let whole = '';
  let shown = '';
  /** The last thing the line wrote was a sentence in its final form. */
  let sure = false;
  /** Such a sentence came after they were done, so it has everything. */
  let last = false;
  let ending = false;
  let dropped = false;
  let done = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const finish = (t: Taken) => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    over(t);
  };
  // Words that were never confirmed can lack their end, and that is often the price. Then the recording is asked, even if they looked right.
  const settle = (complete: boolean) => finish(whole && sure && (complete || last) ? { heard: whole } : complete && !shown ? 'nothing' : 'dropped');
  const wait = () => {
    clearTimeout(timer);
    timer = setTimeout(() => { line.cancel(); settle(false); }, shown && !sure ? WRITING_MS : QUIET_MS);
  };
  const line = open({
    ready() {
      waiting?.forEach((pcm) => line.send(pcm));
      waiting = undefined;
      if (ending) line.end();
    },
    // Each sentence grows in parts and is then said once more in its final form.
    words(text, final) {
      if (done) return;
      shown = [whole, text.trim()].filter(Boolean).join(' ');
      sure = final;
      if (final) whole = shown;
      if (ending) { last = final; wait(); }
      show(shown);
    },
    closed(complete) {
      // Closed before they were done, it hasn't heard the rest, however well it closed.
      dropped = !complete || !ending;
      // Whoever is still talking isn't interrupted. The recording has all of it.
      if (ending) settle(complete);
    },
  });
  return {
    hear(pcm: ArrayBuffer) {
      if (done || ending || dropped) return;
      if (waiting) waiting.push(pcm);
      else line.send(pcm);
    },
    end() {
      if (done || ending) return;
      ending = true;
      if (dropped) return finish('dropped');
      if (!waiting) line.end();
      wait();
    },
    cancel() {
      done = true;
      clearTimeout(timer);
      line.cancel();
    },
  };
}

const DEAF_MS = 1000;
/**
 * Counts sound that is exactly zero, which even a quiet room never is. True after each second of it. Then it is worth asking
 * the phone whether a call has the microphone: Android gives every other app silence, and no error.
 */
export function deafEar() {
  let ms = 0;
  return (db: number, lasted: number): boolean => {
    ms = db > -160 ? 0 : ms + lasted;
    if (ms < DEAF_MS) return false;
    ms = 0;
    return true;
  };
}

/** The loudest moment in 16-bit sound, in dBFS, as a recorder's meter would say it. */
export function loudness(pcm: ArrayBuffer): number {
  let peak = 0;
  for (const x of new Int16Array(pcm)) peak = Math.max(peak, Math.abs(x));
  return peak ? 20 * Math.log10(peak / 32768) : -160;
}
