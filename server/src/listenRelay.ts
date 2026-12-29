import { worldTag } from '../../app/src/core/langs.ts';
import type { Lang } from './provider.ts';

export const MAX_FRAME = 16_000; // 500 ms at 16 kHz, signed 16-bit mono.
const MAX_AUDIO = 30 * 16_000 * 2;
/** The person's tap begins and ends what they say. Waiting for silence instead would add a second to every question. */
const START = '{"event":"speech_start"}';
const END = ['{"event":"speech_end"}', '{"event":"end"}'];

export const endpoint = (base = 'https://api.sarvam.ai') => base + '/speech-to-text-realtime/ws';

/** This address calls Odia `or-IN` and refuses `od-IN`. The one for recordings has it the other way round. */
export function speechUrl(address: string, language: Lang | 'auto', terms?: string[]) {
  const url = new URL(address);
  url.search = new URLSearchParams({ language_code: language === 'auto' ? language : worldTag(language), model: 'saaras:v4', mode: 'codemix', ...(terms && { keyterms: JSON.stringify(terms) }),
    stream_type: 'fast', endpointing: 'manual', encoding: 'linear16', sample_rate: '16000' }).toString();
  return url;
}

type Frame = ArrayBuffer | string;
type Phone = { send(text: string): void; close(code: number): void; readonly bufferedAmount: number };

/** Buffer the handshake in order. The phone's end stops input, but only session.end completes the last transcript. */
export function relay(phone: Phone, disconnect: (code: number) => void) {
  let finished = false;
  let ending = false;
  let bytes = 0;
  let send: ((frame: Frame) => void) | undefined;
  const waiting: Frame[] = [];
  // Only how long each step took, in ms, so a slow line can be found. Never a word of what was said.
  const began = Date.now();
  const took = { open: -1, sound: -1, words: -1, tap: -1, last: -1, parts: 0 };
  const at = () => Date.now() - began;
  // The phone records for 28 seconds, and the last words take up to three more.
  const timer = setTimeout(() => stop(1008), 35_000);

  function stop(code?: number) {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    waiting.length = 0;
    console.log(`listen ${code ?? 'left'} open ${took.open} sound ${took.sound} words ${took.words} parts ${took.parts} tap ${took.tap} last ${took.last}`);
    disconnect(code ?? 1000);
    if (code) phone.close(code);
  }

  return {
    closed: () => stop(),
    failed: () => stop(1011),
    open(write: (frame: Frame) => void) {
      if (finished) return;
      took.open = at();
      send = write;
      write(START);
      for (const frame of waiting) write(frame);
      waiting.length = 0;
    },
    audio(data: unknown) {
      if (finished) return;
      if (ending) return stop(1008);
      if (typeof data === 'string' && data.length <= MAX_FRAME && /^\s*\{\s*"event"\s*:\s*"end"\s*\}\s*$/.test(data)) { ending = true; took.tap = at(); }
      else if (data instanceof ArrayBuffer && data.byteLength && data.byteLength % 2 === 0 && data.byteLength <= MAX_FRAME) {
        if (!bytes) took.sound = at();
        bytes += data.byteLength;
        if (bytes > MAX_AUDIO) return stop(1008);
      } else return stop(1008);
      const frames = typeof data === 'string' ? END : [data];
      if (send) frames.forEach(send);
      else if (waiting.length < 250) waiting.push(...frames);
      else stop(1008);
    },
    transcript(raw: string) {
      if (finished) return;
      let message;
      try { message = JSON.parse(raw); } catch { return stop(1011); }
      const event = message?.event;
      if (event === 'session.end') return stop(1000);
      if (event === 'error') return stop(1011);
      if (event !== 'transcript.partial' && event !== 'transcript.final') return;
      if (typeof message.text !== 'string' || message.text.length > 500) return stop(1011);
      if (phone.bufferedAmount > 64_000) return stop(1008);
      if (message.text && took.words < 0) took.words = at();
      took.parts++;
      took.last = at();
      phone.send(JSON.stringify({ event, text: message.text }));
    },
  };
}
