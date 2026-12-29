import type { Lang } from '../core/types.ts';

/** The words around every page of a recap. What a page says belongs to its look, in `i18n/recap/`. */
const en = {
  of: (n: number, all: number): string => `${n} of ${all}`,
  waits: 'Waits for you',
  paused: 'Paused',
  pause: 'Pause',
  play: 'Play',
  listen: 'Listen',
  stop: 'Stop',
  next: 'Next',
  back: 'Previous page',
  close: 'Close',
  ways: 'See ways to save',
};
export type RecapCopy = typeof en;

const hi: RecapCopy = {
  of: (n, all) => `${all} में से ${n}`,
  waits: 'आपके जवाब का इंतज़ार',
  paused: 'रुका हुआ है',
  pause: 'रोकें',
  play: 'चलाएँ',
  listen: 'सुनें',
  stop: 'बस करें',
  next: 'आगे',
  back: 'पिछला पन्ना',
  close: 'बंद करें',
  ways: 'बचाने के तरीके देखें',
};

const mr: RecapCopy = {
  of: (n, all) => `${all} पैकी ${n}`,
  waits: 'तुमच्या उत्तराची वाट पाहतोय',
  paused: 'थांबलं आहे',
  pause: 'थांबवा',
  play: 'सुरू करा',
  listen: 'ऐका',
  stop: 'पुरे',
  next: 'पुढे',
  back: 'मागचं पान',
  close: 'बंद करा',
  ways: 'वाचवायचे मार्ग बघा',
};

export const recapCopy: Record<Lang, RecapCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };
