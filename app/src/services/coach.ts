import { offlineJob } from '../core/shopJob.ts';
import { runShop } from '../core/shopRun.ts';
import { sampleSources } from '../core/shopSample.ts';
import { sampleWords } from '../i18n/sample.ts';
import type { Spend } from '../core/types.ts';
import { useAI, waitsForYes } from '../state/ai.ts';
import { now, useStore } from '../state/store.ts';
import { liveCoach, tellSeen, wayTo } from './live.ts';
import { parsePurchase } from './parse.ts';
import { phoneVoice } from './phoneVoice.ts';
import { askOnce, onlyTheirs } from './samples.ts';
import { samplePlaces, type Coach } from './types.ts';

const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Runs with no server or key. Words are really read; a recording gives a sample sentence. */
const mock: Coach = {
  mode: 'mock',
  async places(names) {
    if (!useStore.getState().demo) throw new Error('Sorting needs a live server');
    return samplePlaces(names);
  },
  hear: async (_clip, lang) => sampleWords[lang].said,
  understand: async (words, _lang, cats) => parsePurchase(words, cats),
  // The phone answers alone.
  agent: async () => { throw new Error('There is no server'); },
  search: async () => ({ found: [] }),
  answer: async (words) => ({ heard: words, answer: null }),
  shop: (ask, _lang, facts, onEvent) => runShop(ask.kind === 'job' ? { heard: '', job: ask.job } : { heard: ask.text, job: offlineJob(ask.text) }, facts, sampleSources(true), onEvent),
  ...phoneVoice,
  async readDocument(_file, kind) {
    await pause(900);
    const at = (h: string) => `${now().toISOString().slice(0, 8)}26T${h}:00`;
    const rows: [string, string, number, string][] =
      kind === 'receipt'
        ? [['Corner bakery', 'food', 145, '18:20']]
        : kind === 'upi_lite'
          ? [['Tea stall', 'food', 20, '10:15'], ['Parking', 'travel', 30, '12:40']]
          : [['Bookshop', 'shopping', 349, '17:05'], ['Fruit cart', 'groceries', 120, '19:10']];
    return { partial: false, spends: rows.map(([merchant, categoryId, amount, t], i): Spend => ({ id: `mock-${kind}-${i}`, at: at(t), merchant, categoryId, amount, source: kind, ref: `mock-${kind}-${i}` })) };
  },
};

/** Set EXPO_PUBLIC_COACH_URL to our server for real voice. Expo puts these two values inside the app, so neither is a secret. */
const server = process.env.EXPO_PUBLIC_COACH_URL?.replace(/\/+$/, '');
function connected(url: string): Coach {
  const way = wayTo(url);
  const mode = askOnce(way.ask);
  // Asked ahead of time, so nobody waits for it after speaking.
  void mode().catch(() => {});
  const agreed = () => !waitsForYes() && (useStore.getState().demo || useAI.getState().on);
  const live = onlyTheirs(liveCoach(url, process.env.EXPO_PUBLIC_COACH_TOKEN, () => useStore.getState(), agreed), () => useStore.getState().demo, mode);
  return afterYes({
    ...live,
    async recap(request, signal) {
      const demo = useStore.getState().demo;
      if (!demo && (await mode()) !== 'live') throw new Error('Nothing real goes to a stand-in');
      if (!useAI.getState().on || waitsForYes() || demo !== useStore.getState().demo) throw new Error('AI is off');
      return live.recap!(request, signal);
    },
    // A new connection takes about 0.4 seconds, and the system keeps this one open for the calls that follow. A phone that had
    // no connection when the app opened learns the mode here.
    warm: () => (mode.now ? way.warm() : void mode().catch(() => {})),
    // An answer holds amounts and shops, so until they agree the phone reads it out itself.
    prefetch: (text, lang, here) => live.prefetch?.(text, lang, here || !agreed()),
    speak: (text, lang, here) => live.speak(text, lang, here || !agreed()),
    async places(names) {
      // The sample month's shops are made up, so a live server may really sort them.
      const demo = useStore.getState().demo;
      if ((await mode()) === 'mock') { if (demo) return samplePlaces(names); throw new Error('Sorting needs a live server'); }
      return demo ? live.places(names).catch(() => samplePlaces(names)) : live.places(names);
    },
  });
}

/** Before a yes nothing is asked of the server. An invented month then gets what it gets without one, and anything else fails, as with no connection. */
function afterYes(coach: Coach): Coach {
  const { listen, notice, story, plain, prepare } = coach;
  const yes = () => { if (waitsForYes()) throw new Error('AI is off'); };
  const from = () => { if (!waitsForYes()) return coach; if (useStore.getState().demo) return mock; throw new Error('AI is off'); };
  return {
    ...coach,
    ...(listen && { listen: (...all: Parameters<typeof listen>) => { yes(); return listen(...all); } }),
    ...(notice && { notice: async (...all: Parameters<typeof notice>) => { yes(); return notice(...all); } }),
    ...(story && { story: async (...all: Parameters<typeof story>) => { yes(); return story(...all); } }),
    // The made-up sentence of the sample voice is for a copy of the app that says it has no server.
    hear: async (...all) => { yes(); return coach.hear(...all); },
    ...(plain && { plain: async (...all: Parameters<typeof plain>) => { yes(); return plain(...all); } }),
    ...(prepare && { prepare: async (...all: Parameters<typeof prepare>) => { yes(); return prepare(...all); } }),
    agent: async (...all) => { yes(); return coach.agent(...all); },
    search: async (...all) => { yes(); return coach.search(...all); },
    answer: async (...all) => { yes(); return coach.answer(...all); },
    understand: async (...all) => from().understand(...all),
    places: async (names) => from().places(names),
    shop: async (...all) => from().shop(...all),
    readDocument: async (...all) => from().readDocument(...all),
  };
}
const talks = server ? connected(server) : mock;
/** `sh server/dev/talk.sh` sets EXPO_PUBLIC_QUIET, so nothing is read aloud at a desk. */
export const coach: Coach = process.env.EXPO_PUBLIC_QUIET ? { ...talks, speak: async () => {} } : talks;
/** Adds one to our count of openings. A desk's own build, and one without a server, count nothing. */
export const countSeen = server && !process.env.EXPO_PUBLIC_QUIET ? (row: Parameters<typeof tellSeen>[1]) => tellSeen(server, row) : undefined;
