import { getRecordingPermissionsAsync, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioStream } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import type { Lang } from '../core/types.ts';
import { guard } from '../guard';
import { coach } from '../services/coach.ts';
import { barOf } from './ear.ts';
import { deafEar, liveTake, loudness } from './take.ts';
import { BARS, LONGEST_MS, useListen, type Listen, type Outcome } from './useListen.ts';

const FLAT = new Array<number>(BARS).fill(0);
const RATE = 16_000;

/** `heard` is what the live line wrote down, and `ms` how long the last words took. */
export type Said = Outcome | { heard: string; ms: number };
export type Live = Listen & { /** What was understood so far. */ words: string };

/** Listens until they tap, with their words on the screen as they say them. When the line doesn't hold, they get the recording's words instead. */
export function useLive(onEnd: (o: Said) => void, lang: Lang): Live {
  const tell = useRef(onEnd);
  tell.current = onEnd;
  const plain = useListen((o) => tell.current(o));
  const levels = useSharedValue<number[]>(FLAT);
  const [live, setLive] = useState(false);
  const [on, setOn] = useState(false);
  const [words, setWords] = useState('');
  const now = useRef<{ hear(pcm: ArrayBuffer): void; end(): void; cancel(): void }>(undefined);
  const turn = useRef(0);
  const { stream } = useAudioStream({ sampleRate: RATE, channels: 1, encoding: 'int16', onBuffer: ({ data }) => now.current?.hear(data) });

  const shut = useCallback(() => {
    setOn(false);
    if (!stream.isStreaming) return;
    stream.stop();
    // Without this an iPhone would play the coach through the earpiece.
    void setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
  }, [stream]);

  const cancel = useCallback(() => {
    turn.current++;
    now.current?.cancel();
    now.current = undefined;
    shut();
    setWords('');
    plain.cancel();
  }, [plain.cancel, shut]);

  const start = useCallback(async () => {
    cancel();
    const mine = turn.current;
    const still = () => mine === turn.current;
    levels.value = FLAT;
    let history = FLAT;
    let clip = '';
    let ended = 0;
    let seen = '';
    try {
      const allowed = (await getRecordingPermissionsAsync()).granted || (await requestRecordingPermissionsAsync()).granted;
      if (!still()) return;
      if (!allowed) return tell.current('blocked');
      // The line and the microphone open side by side. What is said before the line is there waits for it.
      const take = liveTake((events) => coach.listen!(lang, events), (w) => { if (still()) setWords(seen = w); }, (t) => {
        if (!still()) return;
        now.current = undefined;
        const ms = Date.now() - ended;
        // Without a recording, the words on the screen are the best there is.
        tell.current(t === 'dropped' ? (clip ? { clip: { uri: clip, name: 'speech.wav', mime: 'audio/wav' } } : seen ? { heard: seen, ms } : 'nothing') : t === 'nothing' ? t : { ...t, ms });
      });
      const began = Date.now();
      const deaf = deafEar();
      const end = () => { if (ended) return; ended = Date.now(); shut(); take.end(); };
      now.current = {
        hear(pcm) {
          take.hear(pcm);
          const db = loudness(pcm);
          levels.value = history = [...history.slice(1), barOf(db)];
          // Two bytes for each of the 16 samples in a millisecond.
          if (deaf(db, pcm.byteLength / 32)) void guard.microphoneTaken?.().then((taken) => { if (taken && still() && !ended) { cancel(); tell.current('taken'); } }, () => {});
          if (Date.now() - began > LONGEST_MS) end();
        },
        end,
        cancel: take.cancel,
      };
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true, interruptionMode: 'doNotMix' });
      if (!still()) return;
      await stream.start();
      if (!still() || ended) return shut();
      if (stream.sampleRate !== RATE) throw Error('Another sample rate');
      clip = (await stream.startFileRecordingAsync({ format: 'wav' })).uri.replace(/^file:\/(?!\/)/, 'file:///');
      if (!still() || ended) return;
    } catch {
      // No live line, or a microphone that can't stream. The recorder does it alone.
      if (!still()) return;
      now.current?.cancel();
      now.current = undefined;
      shut();
      setLive(false);
      return plain.start();
    }
    setLive(true);
    setOn(true);
  }, [cancel, lang, levels, plain.start, shut, stream]);

  const finish = useCallback(() => (now.current ? now.current.end() : plain.finish()), [plain.finish]);
  useEffect(() => {
    // Never keep listening once the app is out of sight.
    const sub = AppState.addEventListener('change', (s) => { if (s === 'background' && now.current) { cancel(); tell.current('nothing'); } });
    return () => { sub.remove(); cancel(); };
  }, [cancel]);
  return { levels: live ? levels : plain.levels, on: on || plain.on, words, start, finish, cancel };
}
