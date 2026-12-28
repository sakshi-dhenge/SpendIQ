import { clock, dayName, longDate } from '../core/format.ts';
import type { Heard } from '../core/notes.ts';
import type { Category, Lang } from '../core/types.ts';
import { categoryWords, type CategoryWords as W } from './words.ts';

/** What the app says around a note somebody left for themselves. Their own words are never rewritten or translated. */
type Copy = {
  /** Under their words, when the app opens. `when` is already a whole phrase. */
  from: (when: string) => string;
  yesterday: (time: string) => string;
  hear: string; stop: string;
  after: (time: string) => string; before: (time: string) => string; between: (a: string, b: string) => string;
  today: string; tonight: string; tomorrow: string; tomorrowNight: string; on: (day: string) => string;
  open: { food: string; groceries: string; shopping: string; travel: string; other: (w: W) => string };
  /** How the day and the hour go together, and then the app. */
  join: (parts: string[], open: string) => string;
  /** What happens to it, said once when it is left. */
  forDay: string; forWhile: string;
  /** What the person of the sample month told themselves. */
  sample: string;
};

const en: Copy = {
  from: (when) => `You, ${when}`,
  yesterday: (time) => `yesterday, ${time}`,
  hear: 'Hear it in your voice', stop: 'Stop',
  after: (t) => `after ${t}`, before: (t) => `before ${t}`, between: (a, b) => `between ${a} and ${b}`,
  today: 'today', tonight: 'tonight', tomorrow: 'tomorrow', tomorrowNight: 'tomorrow night', on: (d) => `on ${d}`,
  open: { food: 'when you open a food app', groceries: 'when you open a grocery app', shopping: 'when you open a shopping app', travel: 'when you open a cab app', other: (w) => `when you open an app ${w.for}` },
  join: (parts, open) => (parts.length ? `${parts.join(' ')}, ${open}` : open),
  forDay: 'I’ll show you this then, just for that day.',
  forWhile: 'I’ll show you this then, for up to two weeks.',
  sample: 'There’s dal at home. Heat it up first.',
};

const hi: Copy = {
  from: (when) => `आपके शब्द, ${when}`,
  yesterday: (time) => `कल ${time}`,
  hear: 'अपनी आवाज़ में सुनें', stop: 'रोकें',
  after: (t) => `${t} के बाद`, before: (t) => `${t} से पहले`, between: (a, b) => `${a} से ${b} के बीच`,
  today: 'आज', tonight: 'आज रात', tomorrow: 'कल', tomorrowNight: 'कल रात', on: (d) => `${d} को`,
  open: { food: 'जब खाने का ऐप खुले', groceries: 'जब किराने का ऐप खुले', shopping: 'जब शॉपिंग का ऐप खुले', travel: 'जब कैब का ऐप खुले', other: (w) => `जब ${w.owner} का ऐप खुले` },
  join: (parts, open) => (parts.length ? `${parts.join(' ')}, ${open}` : open),
  forDay: 'यह उसी वक़्त दिखेगा, बस उसी दिन।',
  forWhile: 'यह उसी वक़्त दिखेगा, ज़्यादा से ज़्यादा दो हफ़्ते तक।',
  sample: 'घर पर दाल बनी है। पहले वही गरम कर लो।',
};

const mrCopy: Copy = {
  from: (when) => `तुमचे शब्द, ${when}`,
  yesterday: (time) => `काल ${time}`,
  hear: 'तुमच्या आवाजात ऐका', stop: 'थांबवा',
  after: (t) => `${t} नंतर`, before: (t) => `${t} च्या आधी`, between: (a, b) => `${a} ते ${b} दरम्यान`,
  today: 'आज', tonight: 'आज रात्री', tomorrow: 'उद्या', tomorrowNight: 'उद्या रात्री', on: (d) => `${d} रोजी`,
  open: { food: 'खाण्याचं ॲप उघडलं की', groceries: 'किराण्याचं ॲप उघडलं की', shopping: 'शॉपिंगचं ॲप उघडलं की', travel: 'कॅबचं ॲप उघडलं की', other: (w) => `${w.owner} ॲप उघडलं की` },
  join: (parts, open) => (parts.length ? `${parts.join(' ')}, ${open}` : open),
  forDay: 'हे त्याच वेळी दिसेल, फक्त त्या दिवशी.',
  forWhile: 'हे त्याच वेळी दिसेल, जास्तीत जास्त दोन आठवडे.',
  sample: 'घरी वरण आहे. आधी तेच गरम कर.',
};

export const noteCopy: Record<Lang, Copy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy };

/** "9 pm", "रात 9 बजे". The minutes are said only when there are some. */
function hourName(h: number, lang: Lang): string {
  const d = new Date(2026, 0, 1, Math.floor(h) % 24, Math.round((h % 1) * 60));
  const said = clock(d, lang).replace(':00', '');
  return lang === 'hi-IN' ? `${said} बजे` : lang === 'mr-IN' ? `${said} वाजता` : said;
}
const midday = (key: string) => new Date(`${key}T12:00:00`);
const daysFrom = (a: Date, b: Date) => Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate(), 12).getTime() - new Date(a.getFullYear(), a.getMonth(), a.getDate(), 12).getTime()) / 86_400_000);
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "After 9 pm, when you open a food app". */
export function whenLine(n: Heard, category: Pick<Category, 'id' | 'name'>, lang: Lang, now: Date): string {
  const t = noteCopy[lang];
  const parts: string[] = [];
  const away = n.on ? daysFrom(now, midday(n.on)) : undefined;
  // "Tonight" is kept as they said it, not turned into an hour.
  const night = n.on !== undefined && n.from === 18 && n.until === undefined && away! < 2;
  if (away !== undefined) parts.push(away < 1 ? (night ? t.tonight : t.today) : away === 1 ? (night ? t.tomorrowNight : t.tomorrow) : t.on(away < 7 ? dayName(midday(n.on!), lang) : longDate(midday(n.on!), lang)));
  // Marathi says "रात्री 9 नंतर", without the word that means "at".
  const hour = (h: number) => (lang === 'mr-IN' ? hourName(h, lang).replace(' वाजता', '') : hourName(h, lang));
  if (!night) {
    if (n.from !== undefined && n.until !== undefined) parts.push(t.between(hour(n.from), hour(n.until)));
    else if (n.from !== undefined) parts.push(t.after(hour(n.from)));
    else if (n.until !== undefined) parts.push(t.before(hour(n.until)));
  }
  const open = t.open[category.id as 'food'] ?? t.open.other(categoryWords(lang, category));
  return capital(t.join(parts, open));
}

/** "You, 5:30 pm", with the day once it isn't today. */
export function fromLine(at: Date, lang: Lang, now: Date): string {
  const t = noteCopy[lang];
  const ago = daysFrom(at, now);
  return t.from(ago < 1 ? clock(at, lang) : ago === 1 ? t.yesterday(clock(at, lang)) : longDate(at, lang));
}
