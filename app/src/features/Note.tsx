import { createAudioPlayer } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { noteFor, type Note } from '../core/notes.ts';
import { fromLine, noteCopy, whenLine } from '../i18n/notes.ts';
import { coach } from '../services/coach.ts';
import { clipUri, useNotes } from '../state/notes.ts';
import { useNow, useStore } from '../state/store.ts';
import { T, Tap } from '../ui/kit.tsx';
import { Rise } from '../ui/night.tsx';
import { useTone } from '../ui/tone.ts';
import { playUntilDone, type Playing } from '../voice/player.ts';

const BARS = 22;
const TALL = 20;

/**
 * The note for the card that is open now. It is picked once, so it stays while they read it, and counts as shown once.
 * Pass nothing when the card skips its first page, where a note would be. Call `answered` when they choose something, not when they only swipe the card away.
 */
export function useNoteHere(categoryId?: string): { note?: Note; answered: () => void } {
  const notes = useNotes((s) => s.notes);
  const now = useNow();
  const picked = useRef<string>(undefined);
  picked.current ??= categoryId && noteFor(notes, categoryId, now)?.id;
  const id = picked.current;
  useEffect(() => { if (id) useNotes.getState().shown(id); }, [id]);
  return { note: notes.find((n) => n.id === id), answered: () => { if (id) useNotes.getState().shown(id, true); } };
}

/** Their recording, to hear if they want to. It plays once, only when tapped, and a second tap stops it. */
function Voice({ clip, shape }: { clip: string; shape?: number[] }) {
  const tone = useTone();
  const t = noteCopy[useStore((s) => s.profile.lang)];
  const [part, setPart] = useState<number>();
  const [gone, setGone] = useState(false);
  const playing = useRef<Playing>(undefined);
  const turn = useRef(0);
  const stop = () => {
    turn.current++;
    playing.current?.stop();
    playing.current = undefined;
    setPart(undefined);
  };
  useEffect(() => () => { turn.current++; playing.current?.stop(); }, []);
  const play = async () => {
    const mine = ++turn.current;
    setPart(0);
    coach.hush();
    try {
      const uri = await clipUri(clip);
      if (mine !== turn.current) return;
      if (!uri) return setGone(true);
      const player = createAudioPlayer(uri, { updateInterval: 80 });
      const sub = player.addListener('playbackStatusUpdate', (s) => { if (mine === turn.current && s.duration > 0) setPart(Math.min(1, s.currentTime / s.duration)); });
      playing.current = playUntilDone(player);
      await playing.current.done.finally(() => sub.remove());
      if (mine === turn.current) stop();
    } catch {
      if (mine === turn.current) setGone(true);
    }
  };
  if (gone) return null;
  const on = part !== undefined;
  return (
    <Tap accessibilityLabel={on ? t.stop : t.hear} onPress={() => (on ? stop() : void play())} hitSlop={{ top: 4, bottom: 4, left: 8, right: 8 }} style={{ height: 36, borderRadius: 18, paddingHorizontal: 14, backgroundColor: tone.button, flexDirection: 'row', alignItems: 'center', gap: 2 }}>
      {Array.from({ length: BARS }, (_, i) => (
        <View key={i} style={{ width: 2, borderRadius: 1, height: Math.max(3, TALL * (shape?.[i] ?? 0.3)), backgroundColor: on && i / BARS >= part ? tone.idle : on ? tone.ink : tone.sub }} />
      ))}
    </Tap>
  );
}

/** On the spending card: what they told themselves earlier, as they said it. */
export function NoteLines({ note }: { note: Note }) {
  const tone = useTone();
  const { lang } = useStore((s) => s.profile);
  const now = useNow();
  return (
    <View style={{ gap: 4 }}>
      <T w="m" color={tone.ink} numberOfLines={5} style={{ fontSize: 19, lineHeight: 26, letterSpacing: -0.25 }}>{`“${note.words}”`}</T>
      <View style={{ minHeight: note.clip ? 44 : 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <T color={tone.sub} style={{ fontSize: 14, lineHeight: 20, flexShrink: 1 }}>{fromLine(new Date(note.at), lang, now)}</T>
        {note.clip ? <Voice clip={note.clip} shape={note.shape} /> : null}
      </View>
    </View>
  );
}

/** On the voice screen, just after they leave one: when it will come back, and the words that will. `small` when something else is answered below it. */
export function NoteAnswer({ note, still, small = false }: { note: Note; still: boolean; small?: boolean }) {
  const tone = useTone();
  const { profile: { lang }, categories } = useStore();
  const now = useNow();
  const t = noteCopy[lang];
  const size = small ? 22 : 30;
  return (
    <Rise still={still}>
      <View accessibilityLiveRegion="polite" style={{ gap: small ? 6 : 12 }}>
        <T color={tone.sub} style={{ fontSize: small ? 15 : 17, lineHeight: small ? 21 : 24 }}>{whenLine(note, categories.find((c) => c.id === note.categoryId) ?? categories[0], lang, now)}</T>
        <T w="s" color={tone.ink} style={{ fontSize: size, lineHeight: Math.round(size * 1.25), letterSpacing: -size * 0.03 }}>{`“${note.words}”`}</T>
        {small ? null : <T color={tone.sub} style={{ fontSize: 15, lineHeight: 22 }}>{note.on ? t.forDay : t.forWhile}</T>}
      </View>
    </Rise>
  );
}
