import type { Lang } from '../core/types.ts';
import { inEvery } from './every.ts';
import { peopleCopy, type PersonCopy, type PersonId } from './people.ts';

/** Whose month the live demo can open: the invented people, or the visitor, with a month made around their own answers. */
export type Who = PersonId | 'you';

/** The demo's own first run. English in every language until these are translated. */
const en = {
  name: 'You', line: 'Made from your answers', none: 'Two questions, and the app is yours to try',
  /** On a phone's first page, and then on the greeting it opens. */
  start: 'Start with my own month', begin: 'Set up my month', look: 'Skip, show a sample month',
  /** Under the greeting. */
  first: 'Answer two quick questions, then use the app as your own.',
  /** Under the question about the bank's messages. */
  invented: 'Here the messages are invented, to fit your answers. In the app, this saves you all the typing.',
  reading: 'Making your month',
  phone: 'Try it on your phone', scan: 'Scan it with your camera, or install the Android app.', install: 'Get the Android app',
  failed: 'I couldn’t make your month. Please try again.',
};
export const youCopy = inEvery<typeof en>('youCopy', { 'en-IN': en, 'hi-IN': en, 'mr-IN': en });

/** What is said of whoever's month is open. The visitor's has the sample's shops in it, so its questions fit. */
export function whoCopy(lang: Lang, id: Who): PersonCopy {
  if (id !== 'you') return peopleCopy[lang][id];
  const { name, line } = youCopy[lang];
  return { name, line, asks: peopleCopy[lang].sample.asks };
}
