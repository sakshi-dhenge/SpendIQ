import type { Listening } from '../services/types.ts';

type Line = { send(pcm: ArrayBuffer): void; end(): void; cancel(): void };
/** `dropped` means the line didn't hold, so the recording is sent instead. */
export type Taken = { heard: string } | 'nothing' | 'dropped';

/** The last words come within a second. After this the recording is quicker. */
const LAST_WORDS_MS = 2500;

/** One thing somebody says, written down while they say it. `show` gets the words so far, and `over` is told once. */
export function liveTake(open: (events: Listening) => Line, show: (words: string) => void, over: (t: Taken) => void) {
  let waiting: ArrayBuffer[] | undefined = [];
  let whole = '';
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
  const line = open({
    ready() {
      waiting?.forEach((pcm) => line.send(pcm));
      waiting = undefined;
      if (ending) line.end();
    },
    // Each sentence grows in parts and is then said once more in its final form.
    words(text, final) {
      if (done) return;
      const all = [whole, text.trim()].filter(Boolean).join(' ');
      if (final) whole = all;
      show(all);
    },
    closed(complete) {
      dropped = !complete;
      // Whoever is still talking isn't interrupted. The recording has all of it.
      if (ending) finish(dropped ? 'dropped' : whole ? { heard: whole } : 'nothing');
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
      timer = setTimeout(() => { line.cancel(); finish('dropped'); }, LAST_WORDS_MS);
    },
    cancel() {
      done = true;
      clearTimeout(timer);
      line.cancel();
    },
  };
}

/** The loudest moment in 16-bit sound, in dBFS, as a recorder's meter would say it. */
export function loudness(pcm: ArrayBuffer): number {
  let peak = 0;
  for (const x of new Int16Array(pcm)) peak = Math.max(peak, Math.abs(x));
  return peak ? 20 * Math.log10(peak / 32768) : -160;
}
