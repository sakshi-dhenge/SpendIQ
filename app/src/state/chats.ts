import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Card, Chat, Turn } from '../ai/agent/types.ts';
import { now, sampleRestarted, useStore } from './store.ts';

/** Android reads back at most 2 MB under one name, and a hundred answers are well under one. */
const MOST = { chats: 20, turns: 100 };
/** Coming back within this long goes on with the same conversation. */
const GOES_ON_MS = 30 * 60_000;

type Data = { /** The newest last. */ chats: Chat[]; sample: boolean };
type Actions = {
  /** Adds a turn, or grows the one with its id. The first turn of an unknown `chat` begins it. */
  put(chat: string, turn: Turn): void;
  /** What was done in a turn was taken back, so it says so, and a picture of payments that are gone goes with it. */
  undone(undo: string): void;
  /** They changed a card by hand, so it stays as they left it and the words say what it shows now. */
  changed(turn: string, card: Card, say: string): void;
  clear(): /** Puts them back. */ () => void;
};

/** A card can be changed while the words for it are still on their way. */
const early = new Map<string, { card: Card; say: string }>();
const with_ = (t: Turn, { card, say }: { card: Card; say: string }): Turn => ({ ...t, say, cards: t.cards.map((c) => (c.id === card.id ? card : c)) });

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const lastAt = (c: Chat) => Date.parse(c.turns.at(-1)?.at ?? c.at);

/** The newest that there is room for. The conversation they are in is the last, so it goes only from its beginning. */
export function kept(chats: Chat[]): Chat[] {
  let room = MOST.turns;
  return chats.slice(-MOST.chats).reverse().flatMap((c) => {
    if (!room) return [];
    const turns = c.turns.slice(-room);
    room -= turns.length;
    return [turns.length === c.turns.length ? c : { ...c, turns }];
  }).reverse();
}

/** Before the words held their own lists, those stood beside them. */
type Old = Turn & { points?: string[]; lead?: string; here?: boolean };
const renewed = ({ points, lead: _, here: __, ...t }: Old): Turn => ({ ...t, say: [t.say, ...(points ?? []).map((x) => `- ${x}`)].filter(Boolean).join('\n') });

/** What was asked and answered, only on this phone. */
export const useChats = create<Data & Actions>()(
  persist(
    (set, get) => ({
      chats: [],
      sample: false,
      put: (id, given) => set((s) => {
        const hand = early.get(given.id);
        early.clear();
        const turn = hand && given.cards.some((c) => c.id === hand.card.id) ? with_(given, hand) : given;
        const was = s.chats.find((c) => c.id === id);
        const known = was?.turns.some((t) => t.id === turn.id);
        const turns = known ? was!.turns.map((t) => (t.id === turn.id ? turn : t)) : [...(was?.turns ?? []), turn];
        return { chats: kept([...s.chats.filter((c) => c.id !== id), { id, at: was?.at ?? turn.at, turns }]) };
      }),
      undone: (undo) => set((s) => {
        const here = new Set(useStore.getState().spends.map((x) => x.id));
        const cards = (t: Turn) => t.cards.flatMap((c) => (c.is === 'done' && c.undo === undo ? [{ ...c, undo: undefined, undone: true as const }]
          : c.is === 'look' && c.drawn.as === 'list' && !c.drawn.ids.some((id) => here.has(id)) ? [] : [c]));
        const did = (t: Turn) => t.cards.some((c) => c.is === 'done' && c.undo === undo);
        return { chats: s.chats.map((c) => (c.turns.some(did) ? { ...c, turns: c.turns.map((t) => (did(t) ? { ...t, cards: cards(t) } : t)) } : c)) };
      }),
      changed: (id, card, say) => {
        if (!get().chats.some((c) => c.turns.some((t) => t.id === id))) return void early.set(id, { card, say });
        set((s) => ({ chats: s.chats.map((c) => (c.turns.some((t) => t.id === id) ? { ...c, turns: c.turns.map((t) => (t.id === id ? with_(t, { card, say }) : t)) } : c)) }));
      },
      clear: () => {
        const { chats } = get();
        set({ chats: [] });
        return () => set((s) => ({ chats: kept([...chats, ...s.chats]) }));
      },
    }),
    {
      name: 'spendiq-chats', version: 2, storage: createJSONStorage(() => AsyncStorage), partialize: ({ chats, sample }) => ({ chats, sample }),
      migrate: (was) => { const s = was as Data; return { ...s, chats: s.chats.map((k) => ({ ...k, turns: k.turns.map(renewed) })) }; },
    },
  ),
);

/** The conversation they have only just left. */
export const goesOn = (chats: Chat[], t: Date): string | undefined => {
  const last = chats.at(-1);
  const ago = last ? +t - lastAt(last) : Infinity;
  return ago >= 0 && ago < GOES_ON_MS ? last!.id : undefined;
};
export const recentChat = () => goesOn(useChats.getState().chats, now());

/** The sample month's conversations go when it does, and theirs wait in `features/start/visit.ts`. */
function settle(restarted = false) {
  if (!useStore.persist.hasHydrated() || !useChats.persist.hasHydrated()) return;
  const { demo } = useStore.getState();
  if (restarted || demo !== useChats.getState().sample) useChats.setState({ chats: [], sample: demo });
}
useStore.persist.onFinishHydration(() => settle());
useChats.persist.onFinishHydration(() => settle());
settle();
useStore.subscribe((a, b) => {
  if (a.demo !== b.demo) settle();
  else if (sampleRestarted(a, b)) settle(true);
});
