import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import type { Lang } from '../core/types.ts';
import { coach } from '../services/coach.ts';
import type { PickedFile } from '../services/types.ts';
import { barOf } from './ear.ts';
import { liveTake, loudness } from './take.ts';
import type { Live, Said } from './useLive.ts';
import { BARS, LONGEST_MS, useListen } from './useListen.ts';

const FLAT = new Array<number>(BARS).fill(0);
const RATE = 16_000;
/** 80 ms of sound, so the line of the voice moves as often as on a phone. */
const PIECE = 1280;

/** Runs beside the page, where a browser hands out the sound of the microphone, and passes it on in pieces of 16-bit numbers. */
const PIECES = `registerProcessor('pieces', class extends AudioWorkletProcessor {
  piece = new Int16Array(${PIECE}); n = 0;
  process([[sound]]) {
    for (const x of sound ?? []) {
      this.piece[this.n++] = Math.max(-1, Math.min(1, x)) * 32767;
      if (this.n < ${PIECE}) continue;
      this.port.postMessage(this.piece.buffer, [this.piece.buffer]);
      this.piece = new Int16Array(${PIECE}); this.n = 0;
    }
    return true;
  }
});`;

/** Opens the microphone. `ready` comes once it is allowed, then `hear` with every piece. Gives back what shuts it. */
async function openMic(ready: () => void, hear: (pcm: ArrayBuffer) => void): Promise<() => void> {
  // Made before anything is waited for, or Safari doesn't take it for a part of their tap.
  const sound = new AudioContext({ sampleRate: RATE });
  let stream: MediaStream | undefined;
  const shut = () => { stream?.getTracks().forEach((t) => t.stop()); void sound.close().catch(() => {}); };
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    ready();
    const code = URL.createObjectURL(new Blob([PIECES], { type: 'text/javascript' }));
    await sound.audioWorklet.addModule(code).finally(() => URL.revokeObjectURL(code));
    const pieces = new AudioWorkletNode(sound, 'pieces', { numberOfOutputs: 0 });
    pieces.port.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => hear(data);
    sound.createMediaStreamSource(stream).connect(pieces);
    await sound.resume();
    return shut;
  } catch (e) {
    shut();
    throw e;
  }
}

/** All of it as one recording, for when the line didn't hold. */
function recording(pieces: ArrayBuffer[]): PickedFile {
  const bytes = pieces.length * PIECE * 2;
  const head = new DataView(new ArrayBuffer(44));
  [0x52494646, 0, 0x57415645, 0x666d7420].forEach((n, i) => head.setUint32(4 * i, n));
  head.setUint32(4, 36 + bytes, true);
  [[16, 16], [24, RATE], [28, RATE * 2], [40, bytes]].forEach(([at, n]) => head.setUint32(at, n, true));
  [[20, 1], [22, 1], [32, 2], [34, 16]].forEach(([at, n]) => head.setUint16(at, n, true));
  head.setUint32(36, 0x64617461);
  return { uri: URL.createObjectURL(new Blob([head, ...pieces], { type: 'audio/wav' })), name: 'speech.wav', mime: 'audio/wav' };
}

/** As on a phone: their words on the screen as they say them, and the recording when the line doesn't hold. */
export function useLive(onEnd: (o: Said) => void, lang: Lang): Live {
  const tell = useRef(onEnd);
  tell.current = onEnd;
  const plain = useListen((o) => tell.current(o));
  const levels = useSharedValue<number[]>(FLAT);
  const [live, setLive] = useState(false);
  const [on, setOn] = useState(false);
  const [words, setWords] = useState('');
  const now = useRef<{ end(): void; cancel(): void }>(undefined);
  const turn = useRef(0);

  const cancel = useCallback(() => {
    turn.current++;
    now.current?.cancel();
    now.current = undefined;
    setOn(false);
    setWords('');
    plain.cancel();
  }, [plain.cancel]);

  const start = useCallback(async () => {
    cancel();
    const mine = turn.current;
    const still = () => mine === turn.current;
    levels.value = FLAT;
    let history = FLAT;
    let seen = '';
    let ended = 0;
    let shut = () => {};
    let take: ReturnType<typeof liveTake> | undefined;
    const pieces: ArrayBuffer[] = [];
    const end = () => {
      // Done before the microphone was open, so nobody was heard.
      if (!take) { cancel(); return tell.current('nothing'); }
      if (ended) return;
      ended = Date.now();
      setOn(false);
      shut();
      take.end();
    };
    now.current = { end, cancel: () => { shut(); take?.cancel(); } };
    try {
      const listen = coach.listen;
      if (!listen) throw Error('No live line');
      const close = await openMic(() => {
        if (!still()) return;
        take = liveTake((events) => listen(lang, events), (w) => { if (still()) setWords(seen = w); }, (t) => {
          if (!still()) return;
          now.current = undefined;
          const ms = Date.now() - ended;
          tell.current(t === 'dropped' ? (pieces.length ? { clip: recording(pieces) } : seen ? { heard: seen, ms } : 'nothing') : t === 'nothing' ? t : { ...t, ms });
        });
      }, (pcm) => {
        if (!still() || ended) return;
        pieces.push(pcm);
        take?.hear(pcm);
        levels.value = history = [...history.slice(1), barOf(loudness(pcm))];
        if (pieces.length * 80 > LONGEST_MS) end();
      });
      if (!still() || ended) return close();
      shut = close;
    } catch (e) {
      if (!still()) return;
      take?.cancel();
      now.current = undefined;
      if (e instanceof DOMException && e.name === 'NotAllowedError') return tell.current('blocked');
      setLive(false);
      return plain.start();
    }
    setLive(true);
    setOn(true);
  }, [cancel, lang, levels, plain.start]);

  const finish = useCallback(() => (now.current ? now.current.end() : plain.finish()), [plain.finish]);
  useEffect(() => {
    // Never keep listening once the page is out of sight.
    const sub = AppState.addEventListener('change', (s) => { if (s === 'background' && now.current) { cancel(); tell.current('nothing'); } });
    return () => { sub.remove(); cancel(); };
  }, [cancel]);
  return { levels: live ? levels : plain.levels, on: on || plain.on, words, start, finish, cancel };
}
