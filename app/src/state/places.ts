import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { namesToSort as NamesToSort } from '../ai/outbound.ts';
import { chosenAlone, isOnePayee, lesson, payeeKey, withLearned, type Learned } from '../core/learned.ts';
import { isFinance, keptApart, type Kind } from '../core/merchants.ts';
import { countsAsSpent, inMonth } from '../core/money.ts';
import { monthlyLoans } from '../core/repeats.ts';
import { useAI } from './ai.ts';
import { loadPlaceSorter } from './placesSort.ts';
import { now, onImportSettle, onRecategorise, sampleRestarted, useStore } from './store.ts';

type Data = {
  /** By `payeeKey`. */
  learned: Record<string, Learned>;
  /** Names AI has already seen, so one it couldn't tell is never sent twice. */
  asked: string[];
};
type State = Data & {
  busy: boolean;
  /** Asks AI about the names left over that it hasn't seen, and returns how many it placed. It runs by itself and never fails loudly. */
  sort(): Promise<number>;
  /**
   * One answer covers every payment to this payee, past and future. For a person, or a payee without a name, it covers this
   * month's only. `categoryId: 'other'` means no budget. When the answer was about one payment, `just` is its id, and others
   * they had already sorted one by one stay where they put them. Returns what takes it back.
   */
  teach(merchant: string, to: { categoryId: string; kind?: Kind }, just?: string): () => void;
};

const empty: Data = { learned: {}, asked: [] };
/** The most the server takes at once. */
const AT_ONCE = 40;

/** The sample month and their own month never share an answer, even one that was on its way. */
let month = 0;
/** After a failure it waits until the app is opened again. */
let failed = false;

function applyLearned(rows: ReturnType<typeof useStore.getState>['spends'], learned: Data['learned']) {
  return Object.keys(learned).length ? withLearned(rows, learned) : rows;
}

function settle() {
  const { spends } = useStore.getState();
  const rows = monthlyLoans(applyLearned(spends, usePlaces.getState().learned));
  if (rows !== spends) useStore.setState({ spends: rows });
}

function unasked(namesToSort: typeof NamesToSort) {
  const { spends, readMessages, demo } = useStore.getState();
  // The sample month's shops are made up, so they are sorted without asking.
  return demo || useAI.getState().on ? namesToSort(spends, now(), new Set(usePlaces.getState().asked), readMessages || demo) : [];
}

/** What is known about payees beyond the rules. It stays on this phone. */
export const usePlaces = create<State>()(
  persist(
    (set, get) => ({
      ...empty,
      busy: false,
      sort: async () => {
        if (get().busy || failed || !useStore.getState().ready) return 0;
        const { demo } = useStore.getState();
        if (!demo && !useAI.getState().on) return 0;
        const mine = month;
        const loaded = loadPlaceSorter();
        const { namesToSort, coach } = 'then' in loaded ? await loaded : loaded;
        if (mine !== month || get().busy || failed || !useStore.getState().ready) return 0;
        let placed = 0;
        // Payments that arrive while AI is thinking are asked about next.
        for (let names = unasked(namesToSort); names.length; names = unasked(namesToSort)) {
          const sent = names.slice(0, AT_ONCE);
          set({ busy: true });
          const answer = await coach.places(sent).catch(() => undefined);
          if (mine !== month) return 0;
          if (!answer) {
            failed = true;
            break;
          }
          const found = answer.filter((p) => sent.some((name) => name === p.said) && p.kind !== 'person' && p.kind !== 'cash' && !isFinance(p.kind) && String(p.kind) !== 'finance');
          set((s) => ({
            asked: [...s.asked, ...sent.map(payeeKey)],
            // Something they moved while AI was thinking stays.
            learned: { ...s.learned, ...Object.fromEntries(found.filter((p) => s.learned[payeeKey(p.said)]?.by !== 'you').map((p) => [payeeKey(p.said), { name: p.name, kind: p.kind, by: 'ai' as const }])) },
          }));
          settle();
          placed += found.length;
        }
        if (get().busy) set({ busy: false });
        return placed;
      },
      teach: (merchant, { categoryId, kind }, just) => {
        const key = payeeKey(merchant);
        const { spends, categories } = useStore.getState();
        const same = spends.filter((s) => payeeKey(s.merchant) === key && s.source !== 'plan');
        const before = new Map(same.map((s) => [s.id, s]));
        const had = get().learned[key];
        if (same.length ? same.some(isOnePayee) : isOnePayee({ merchant, source: 'sms' })) {
          const known = lesson(merchant, categoryId, categories.find((c) => c.id === categoryId)?.icon, kind, had);
          set((s) => ({ learned: { ...s.learned, [key]: known } }));
          const alone = new Set(same.filter((s) => isOnePayee(s) && (just ? s.id === just : chosenAlone(s))).map((s) => s.id));
          if (alone.size && known.kind) useStore.setState((s) => ({ spends: s.spends.map((x) => (alone.has(x.id) ? { ...x, categoryId, needsReview: false, place: { name: known.name, kind: known.kind!, by: 'you' as const } } : x)) }));
          settle();
        }
        const only = new Set(same.filter((s) => !isOnePayee(s) && (countsAsSpent(s) || keptApart(s)) && inMonth(s.at, now())).map((s) => s.id));
        if (only.size) {
          const chosen = lesson(merchant, categoryId, categories.find((c) => c.id === categoryId)?.icon, kind);
          useStore.setState((s) => ({ spends: s.spends.map((x) => (only.has(x.id) ? { ...x, categoryId, needsReview: false, place: { name: merchant, kind: chosen.kind!, by: 'you' as const } } : x)) }));
        }
        return () => {
          set(({ learned: { [key]: _, ...rest } }) => ({ learned: had ? { ...rest, [key]: had } : rest }));
          useStore.setState((s) => ({ spends: s.spends.map((x) => { const was = before.get(x.id); return was ? { ...x, categoryId: was.categoryId, needsReview: was.needsReview, place: was.place } : x; }) }));
        };
      },
    }),
    // `busy` is never saved, or a call cut off by closing the app would stop every later one.
    { name: 'spendiq-places', version: 1, storage: createJSONStorage(() => AsyncStorage), partialize: ({ learned, asked }) => ({ learned, asked }) },
  ),
);

onRecategorise((s, categoryId) => (isOnePayee(s) ? usePlaces.getState().teach(s.merchant, { categoryId }, s.id) : undefined));
onImportSettle((rows) => {
  if (!usePlaces.persist.hasHydrated()) return rows;
  const learned = usePlaces.getState().learned;
  const after = applyLearned(rows, learned);
  return after === rows ? rows : monthlyLoans(after);
});

/** New payments get what is already known, and AI is asked about the rest. */
let lastSettledSpends: ReturnType<typeof useStore.getState>['spends'] | undefined;
let lastSettledLearned: Data['learned'] | undefined;

function arrived() {
  if (!useStore.persist.hasHydrated() || !usePlaces.persist.hasHydrated()) return;
  const { spends } = useStore.getState();
  const { learned } = usePlaces.getState();
  if (spends !== lastSettledSpends || learned !== lastSettledLearned) {
    settle();
    lastSettledSpends = useStore.getState().spends;
    lastSettledLearned = usePlaces.getState().learned;
  }
  void usePlaces.getState().sort();
}
function opened() {
  failed = false;
  arrived();
}

useStore.subscribe((a, b) => {
  if (!useStore.persist.hasHydrated() || !usePlaces.persist.hasHydrated()) return;
  // Starting the sample month again, or leaving it, also forgets what was learned there.
  if (sampleRestarted(a, b) || a.demo !== b.demo) {
    month++;
    usePlaces.setState({ ...empty, busy: false });
    opened();
  } else if (a.spends.length > b.spends.length || a.readBy !== b.readBy || a.ready !== b.ready) arrived();
});
useAI.subscribe((a, b) => { if (a.on && !b.on) opened(); });
useStore.persist.onFinishHydration(opened);
usePlaces.persist.onFinishHydration(opened);
AppState.addEventListener('change', (state) => { if (state === 'active') opened(); });
opened();
