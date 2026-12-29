import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { noteCopy } from '../i18n/notes.ts';
import { isOver, shapeOf, type Heard, type Note } from '../core/notes.ts';
import { now, sampleRestarted, useStore } from './store.ts';

type Data = { notes: Note[]; sample: boolean; /** Recordings may be on the phone, even when no note names one any more. */ clips: boolean };
type Actions = {
  /** Keeps a note, and a copy of the recording it was said in. `levels` is what the microphone heard, for drawing it. */
  leave(heard: Heard, recording?: { uri: string; levels?: readonly number[] }): Note;
  /** It was on the card. `answered` once they have done something about it, so it rests till tomorrow. */
  shown(id: string, answered?: boolean): void;
  remove(id: string): void;
  /** Puts back what `remove` took away. */
  restore(n: Note): void;
};

/** Long enough to undo a removal with its sound. After that the recording is gone for good. */
const UNDO_MS = 15_000;
const PREFIX = 'note-';
const empty: Omit<Data, 'clips'> = { notes: [], sample: false };
/** What somebody in the sample month told themselves on a better evening. It holds at any hour, so whoever tries the pretend food app at lunch sees it too. */
const sampleNote = (): Note => ({ id: 'sample', at: '2026-12-20T20:40:00', words: noteCopy[useStore.getState().profile.lang].sample, categoryId: 'food', shown: 0 });
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
// Loaded only when there is a recording, so the web and the tests never need it.
const files = () => import('expo-file-system');

/** A browser's recording ends with its page, so only a real file is kept. */
async function keepClip(id: string, uri: string): Promise<string | undefined> {
  if (!uri.startsWith('file:')) return undefined;
  const { File, Paths } = await files();
  const name = `${PREFIX}${id}${/\.\w+$/.exec(uri)?.[0] ?? '.m4a'}`;
  await new File(uri).copy(new File(Paths.document, name));
  return name;
}
/** Where a note's recording is now, or nothing when it is gone. */
export async function clipUri(clip: string): Promise<string | undefined> {
  const { File, Paths } = await files();
  const file = new File(Paths.document, clip);
  return file.exists ? file.uri : undefined;
}

/** Recordings on their way in, which no note names yet. */
const copying = new Set<string>();
/** Deletes every recording that no note needs, including any left behind when the app was closed too soon. */
async function sweep() {
  if (!useNotes.getState().clips) return;
  const { File, Paths } = await files();
  const needed = new Set(useNotes.getState().notes.flatMap((n) => n.clip ?? []));
  for (const f of Paths.document.list()) if (f instanceof File && f.name.startsWith(PREFIX) && !needed.has(f.name) && !copying.has(f.name.replace(/\.\w+$/, ''))) f.delete();
  if (!needed.size && !copying.size) useNotes.setState({ clips: false });
}
const tidy = () => void sweep().catch(() => {});

/** The words somebody left for themselves. They stay on this phone, and so does the recording. */
export const useNotes = create<Data & Actions>()(
  persist(
    (set, get) => ({
      ...empty,
      clips: false,
      leave: (heard, recording) => {
        const shape = recording?.levels && shapeOf(recording.levels);
        const note: Note = { ...heard, id: newId(), at: now().toISOString(), shown: 0, ...(shape && { shape }) };
        const kept = !!recording?.uri.startsWith('file:');
        set((s) => ({ notes: [...s.notes.filter((n) => !isOver(n, now())), note], clips: s.clips || kept }));
        if (recording && kept) {
          copying.add(PREFIX + note.id);
          // The words are what matters. Without the sound the note is still whole.
          void keepClip(note.id, recording.uri).catch(() => undefined).then((clip) => {
            if (clip) set((s) => ({ notes: s.notes.map((n) => (n.id === note.id ? { ...n, clip } : n)) }));
            copying.delete(PREFIX + note.id);
            tidy();
          });
        }
        return note;
      },
      shown: (id, answered = false) =>
        set((s) => ({ notes: s.notes.map((n) => (n.id !== id ? n : answered ? { ...n, answered: now().toISOString() } : { ...n, shown: n.shown + 1 })) })),
      remove: (id) => {
        if (!get().notes.some((n) => n.id === id)) return;
        set((s) => ({ notes: s.notes.filter((n) => n.id !== id) }));
        setTimeout(tidy, UNDO_MS);
      },
      restore: (n) => {
        set((s) => (s.notes.some((x) => x.id === n.id) ? s : { notes: [...s.notes, n] }));
      },
    }),
    { name: 'spendiq-notes', version: 1, storage: createJSONStorage(() => AsyncStorage), partialize: ({ notes, sample, clips }) => ({ notes, sample, clips }) },
  ),
);

/** Drops the notes that are finished. The sample month keeps its own, and leaving it takes them away. */
function settle(restarted = false) {
  if (!useStore.persist.hasHydrated() || !useNotes.persist.hasHydrated()) return;
  const { demo } = useStore.getState();
  const { notes, sample } = useNotes.getState();
  if (demo !== sample || restarted) useNotes.setState({ notes: demo ? [sampleNote()] : [], sample: demo });
  else if (notes.some((n) => isOver(n, now()))) useNotes.setState({ notes: notes.filter((n) => !isOver(n, now())) });
  tidy();
}
useStore.persist.onFinishHydration(() => settle());
useNotes.persist.onFinishHydration(() => settle());
settle();
useStore.subscribe((a, b) => {
  if (a.demo !== b.demo) settle();
  else if (sampleRestarted(a, b)) settle(true);
  else if (a.demoClock !== b.demoClock || a.ready !== b.ready) settle();
  else if (a.profile.lang !== b.profile.lang && useNotes.getState().sample) useNotes.setState((s) => ({ notes: s.notes.map((n) => (n.id === 'sample' ? { ...n, words: noteCopy[a.profile.lang].sample } : n)) }));
});
