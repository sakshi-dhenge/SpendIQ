import type { Coach } from './types.ts';

/** What `/health` says: "live", "mock" without a key, or "stand-in" when another company's model plays Sarvam on a developer's computer. */
export type Mode = { (): Promise<string>; /** The answer, once there is one. */ now?: string };

/**
 * A server without a key answers a recording or a photo with a made-up one, which must never reach a real month. Words are
 * really read, so they go through. A stand-in gets the sample month only: nothing real is sent to it, not even a line to say.
 */
export function onlyTheirs(coach: Coach, inSampleMonth: () => boolean, mode: Mode): Coach {
  const allowed = async (upload = false) => {
    if (inSampleMonth()) return;
    const is = await mode();
    if (is === 'stand-in' || (upload && is === 'mock')) throw new Error(`Nothing real goes to a server that is "${is}"`);
  };
  const { listen, notice, story, plain } = coach;
  return {
    ...coach,
    standIn: () => mode.now === 'stand-in',
    ...(listen && { listen: (...all: Parameters<typeof listen>) => { if (!inSampleMonth() && mode.now !== 'live') throw new Error('Not live'); return listen(...all); } }),
    hear: async (...all) => { await allowed(true); return coach.hear(...all); },
    readDocument: async (...all) => { await allowed(true); return coach.readDocument(...all); },
    understand: async (...all) => { await allowed(); return coach.understand(...all); },
    ...(notice && { notice: async (...all: Parameters<typeof notice>) => { await allowed(); return notice(...all); } }),
    ...(story && { story: async (...all: Parameters<typeof story>) => { await allowed(); return story(...all); } }),
    ...(plain && { plain: async (...all: Parameters<typeof plain>) => { await allowed(); return plain(...all); } }),
    agent: async (...all) => { await allowed(); return coach.agent(...all); },
    search: async (...all) => { await allowed(); return coach.search(...all); },
    answer: async (...all) => { await allowed(); return coach.answer(...all); },
    places: async (...all) => { await allowed(); return coach.places(...all); },
    shop: async (...all) => { await allowed(); return coach.shop(...all); },
    // Never waits, so that a hush can't come before the line it is meant for.
    ...(coach.prefetch && { prefetch: (text, lang, here) => coach.prefetch!(text, lang, here || (!inSampleMonth() && (!mode.now || mode.now === 'stand-in'))) }),
    speak: (text, lang, here) => coach.speak(text, lang, here || (!inSampleMonth() && (!mode.now || mode.now === 'stand-in'))),
  };
}

/** Asks once and remembers the answer. A failed try is forgotten, so the next one asks again. */
export function askOnce(health: () => Promise<{ mode?: string }>): Mode {
  let known: Promise<string> | undefined;
  const ask: Mode = () => (known ??= health().then((h) => (ask.now = h.mode ?? 'live')).catch((e: unknown) => { known = undefined; throw e; }));
  return ask;
}
