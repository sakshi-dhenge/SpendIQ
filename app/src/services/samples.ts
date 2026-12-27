import type { Coach, Said } from './types.ts';

/**
 * A server without a key answers a recording or a photo with a made-up one. That is right in the sample month, and must
 * never reach a real one. Typed words are really read, so they always go through.
 */
export function onlyTheirs(coach: Coach, inSampleMonth: () => boolean, serverHasOnlySamples: () => Promise<boolean>): Coach {
  const check = async () => { if (!inSampleMonth() && (await serverHasOnlySamples())) throw new Error('The server has only samples'); };
  const checkSaid = async (said: Said) => { if (said.kind === 'audio') await check(); };
  return {
    ...coach,
    understand: async (said, ...rest) => { await checkSaid(said); return coach.understand(said, ...rest); },
    route: async (said, ...rest) => { await checkSaid(said); return coach.route(said, ...rest); },
    answer: async (said, ...rest) => { await checkSaid(said); return coach.answer(said, ...rest); },
    readDocument: async (...all) => { await check(); return coach.readDocument(...all); },
  };
}

/** Asks once and remembers the answer. A failed try is forgotten, so the next one asks again. */
export function askOnce(health: () => Promise<{ mode?: string }>): () => Promise<boolean> {
  let known: Promise<boolean> | undefined;
  return () => (known ??= health().then((h) => h.mode === 'mock').catch((e: unknown) => { known = undefined; throw e; }));
}
