import { count, rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';

/** What the voice is called. She speaks as a warm young woman, with respect. The name stands only here. */
export const VOICE_NAME = 'Savvy';

/** What stands on the talk screen around an answer. The answers themselves are in `screen.ts`. */
const en = {
  /** For days and parts of the day, where the name leads and not the amount. `lead` is what the money was: "on food this month". */
  most: (part: string, all: string, lead: string) => `the most: ${part} of the ${all} ${lead}`,
  /** "Fridays", as something that comes back. */
  weekday: (day: string) => `${day}s`,
  often: (now: number, before: number) => `${now === 1 ? 'Once' : now ? `${now} times` : 'Not at all'}, ${before ? `it was\u00a0${before === 1 ? 'once' : before}` : 'and not before'}`,
  than: (n: number, more: boolean) => `${rupees(n)} ${more ? 'more' : 'less'}`,
  timesThan: (n: number, more: boolean) => `${n} ${more ? 'more' : 'fewer'}`,
  payments: (n: number) => count(n, 'payment'),
  more: (n: number) => `Show ${n} more`,
  noTime: 'No time',
  days: { weekdays: 'Weekdays', weekends: 'Weekends' },
  /** For someone who can't see the blocks. */
  picture: (n: number, each: number) => `${count(n, 'payment')}, drawn as blocks as big as each cost.${each > 1 ? ` One block stands for up to ${each} payments.` : ''}`,
  back: (what: string) => `Go back to ${what}`,
  listening: `${VOICE_NAME} is listening`,
  /** Over the microphone while it is open. It stays open until they tap. */
  tapWhenDone: 'Tap when you’re done',
  noted: 'I’ll remember this',
  undo: 'Undo',
  ai: { title: 'Sarvam’s AI hears you and sees your payments.', note: 'It never gets your name, number or email.', on: 'Turn on', off: 'Not now' },
};
type Copy = typeof en;
const hi: Copy = {
  most: (part, all, lead) => `सबसे ज़्यादा: ${lead} ${all} में से ${part}`,
  weekday: (day) => day,
  often: (now, before) => `${now ? `${now} बार` : 'एक बार भी नहीं'}, पहले ${before ? `${before} बार` : 'कभी नहीं'}`,
  than: (n, more) => `${rupees(n)} ${more ? 'ज़्यादा' : 'कम'}`,
  timesThan: (n, more) => `${n} ${more ? 'ज़्यादा' : 'कम'}`,
  payments: (n) => `${n} पेमेंट`,
  more: (n) => `${n} और दिखाएँ`,
  noTime: 'पता नहीं',
  days: { weekdays: 'सोम-शुक्र', weekends: 'वीकेंड' },
  picture: (n, each) => `${n} पेमेंट, हर एक का खाना उतना बड़ा जितनी रकम।${each > 1 ? ` एक खाने में ${each} तक पेमेंट हैं।` : ''}`,
  back: (what) => `${what} पर वापस जाएँ`,
  listening: `${VOICE_NAME} सुन रही है`,
  tapWhenDone: 'बोल लेने के बाद टैप करें',
  noted: 'यह मुझे याद रहेगा',
  undo: 'वापस लें',
  ai: { title: 'Sarvam का AI आपकी बात सुनेगा और आपके पेमेंट देखेगा।', note: 'आपका नाम, नंबर या ईमेल उसे कभी नहीं मिलता।', on: 'चालू करें', off: 'अभी नहीं' },
};
const mr: Copy = {
  most: (part, all, lead) => `सगळ्यात जास्त: ${lead} ${all} पैकी ${part}`,
  weekday: (day) => day,
  often: (now, before) => { const t = (n: number) => (n === 1 ? 'एकदा' : n ? `${n} वेळा` : 'एकदाही नाही'); return `${t(now)}, आधी ${t(before)}`; },
  than: (n, more) => `${rupees(n)} ${more ? 'जास्त' : 'कमी'}`,
  timesThan: (n, more) => `${n} ${more ? 'जास्त' : 'कमी'}`,
  payments: (n) => `${n} ${n === 1 ? 'पेमेंट' : 'पेमेंट्स'}`,
  more: (n) => `आणखी ${n} दाखवा`,
  noTime: 'माहीत नाही',
  days: { weekdays: 'सोम-शुक्र', weekends: 'वीकेंड' },
  picture: (n, each) => `${n} ${n === 1 ? 'पेमेंट' : 'पेमेंट्स'}, प्रत्येकाचा चौकोन रकमेएवढा मोठा.${each > 1 ? ` एका चौकोनात ${each} पर्यंत पेमेंट्स आहेत.` : ''}`,
  back: (what) => `${what} वर परत जा`,
  listening: `${VOICE_NAME} ऐकते आहे`,
  tapWhenDone: 'बोलून झालं की टॅप करा',
  noted: 'हे माझ्या लक्षात राहील',
  undo: 'मागे घ्या',
  ai: { title: 'Sarvam चं AI तुमचं बोलणं ऐकेल आणि तुमची पेमेंट्स पाहील.', note: 'तुमचं नाव, नंबर किंवा ईमेल त्याला कधीच मिळत नाही.', on: 'सुरू करा', off: 'आत्ता नको' },
};
export const talkCopy: Record<Lang, Copy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };
