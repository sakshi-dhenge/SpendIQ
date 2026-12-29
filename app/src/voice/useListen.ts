import { AudioQuality, getRecordingPermissionsAsync, IOSOutputFormat, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder, type RecordingOptions } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';
import type { PickedFile } from '../services/types.ts';
import { guard } from '../guard';
import { barOf, createEar } from './ear.ts';
import { deafEar } from './take.ts';

const TICK_MS = 80;
export const BARS = 36;
const FLAT = new Array<number>(BARS).fill(0);

/** Small, clear speech: a five second sentence is about 20 KB, so it uploads quickly on a weak connection. */
const SPEECH: RecordingOptions = {
  isMeteringEnabled: true,
  extension: '.m4a',
  sampleRate: 16_000,
  numberOfChannels: 1,
  bitRate: 32_000,
  android: { outputFormat: 'mpeg4', audioEncoder: 'aac', audioSource: 'voice_recognition' },
  ios: { outputFormat: IOSOutputFormat.MPEG4AAC, audioQuality: AudioQuality.MEDIUM },
  web: { mimeType: 'audio/webm', bitsPerSecond: 32_000 },
};

/** `blocked` means the microphone isn't allowed, `taken` that a call or another app has it. `nothing` means nobody spoke. */
export type Outcome = { clip: PickedFile } | 'nothing' | 'blocked' | 'taken';

export type Listen = {
  /** The last few seconds of loudness, newest at the end, each between 0 and 1. */
  levels: SharedValue<number[]>;
  /** True from the moment the microphone is really open. */
  on: boolean;
  start(): Promise<void>;
  /** They are done talking. */
  finish(): void;
  cancel(): void;
};

/** Our server takes recordings of up to 30 seconds. */
export const LONGEST_MS = 28_000;

/**
 * Records what somebody says. `until` is who ends it: "tap" keeps the microphone open until they tap again, and "quiet" ends by
 * itself when they stop talking, for the card over another app, where there is no time to tap twice.
 */
export function useListen(onEnd: (o: Outcome) => void, until: 'tap' | 'quiet' = 'tap'): Listen {
  const recorder = useAudioRecorder(SPEECH);
  const levels = useSharedValue<number[]>(FLAT);
  const [on, setOn] = useState(false);
  const tell = useRef(onEnd);
  tell.current = onEnd;
  // Counts recordings, so a slow microphone that opens after the card closed is shut again.
  const turn = useRef(0);
  const tick = useRef<ReturnType<typeof setInterval>>(undefined);
  const open = useRef(false);
  /** The recording whose microphone is still opening. */
  const opening = useRef(0);

  const close = useCallback(async () => {
    clearInterval(tick.current);
    setOn(false);
    if (!open.current) return undefined;
    open.current = false;
    try {
      await recorder.stop();
    } finally {
      // Without this an iPhone would play the coach through the earpiece.
      void setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
    }
    return recorder.uri ?? undefined;
  }, [recorder]);

  const end = useCallback(async (heard: boolean) => {
    if (!open.current) return;
    const mine = ++turn.current;
    const uri = await close().catch(() => undefined);
    if (mine !== turn.current) return;
    tell.current(heard && uri ? { clip: { uri, name: 'speech.m4a', mime: 'audio/mp4' } } : 'nothing');
  }, [close]);

  const start = useCallback(async () => {
    const mine = ++turn.current;
    opening.current = mine;
    levels.value = FLAT;
    try {
      const allowed = (await getRecordingPermissionsAsync()).granted || (await requestRecordingPermissionsAsync()).granted;
      if (mine !== turn.current) return;
      if (!allowed) return tell.current('blocked');
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true, interruptionMode: 'doNotMix' });
      await recorder.prepareToRecordAsync();
      open.current = true;
      if (mine !== turn.current) {
        // A browser lets go of the microphone only when a recording that began is stopped.
        if (Platform.OS === 'web') recorder.record();
        return void close().catch(() => {});
      }
      recorder.record();
      if (!recorder.isRecording) throw Error('Microphone did not start');
    } catch {
      if (mine === turn.current) await close().catch(() => {});
      if (mine === turn.current) tell.current('blocked');
      return;
    }
    setOn(true);
    const ear = createEar();
    const deaf = deafEar();
    const began = Date.now();
    let history = FLAT;
    tick.current = setInterval(() => {
      const db = recorder.getStatus().metering ?? -160;
      history = [...history.slice(1), barOf(db)];
      levels.value = history;
      const ms = Date.now() - began;
      const h = until === 'quiet' ? ear.hear(db, ms) : ms < LONGEST_MS ? 'more' : 'done';
      if (h !== 'more') return void end(h === 'done');
      if (deaf(db, TICK_MS)) void guard.microphoneTaken?.().then((taken) => { if (taken && mine === turn.current) { turn.current++; void close().catch(() => {}); tell.current('taken'); } }, () => {});
    }, TICK_MS);
  }, [close, end, levels, recorder, until]);

  const cancel = useCallback(() => {
    turn.current++;
    void close().catch(() => {});
  }, [close]);
  const finish = useCallback(() => {
    if (open.current || opening.current !== turn.current) return void end(true);
    // Done before the microphone was open: nobody was heard, and it must not open after this.
    cancel();
    tell.current('nothing');
  }, [cancel, end]);
  useEffect(() => {
    // Never keep listening once the app is out of sight.
    const sub = AppState.addEventListener('change', (s) => s === 'background' && open.current && void end(false));
    return () => {
      sub.remove();
      cancel();
    };
  }, [cancel, end]);
  return { levels, on, start, finish, cancel };
}
