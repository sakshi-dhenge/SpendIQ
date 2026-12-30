import type { AskAnswer } from '../../core/ask.ts';
import { farDate, longDate, rupees } from '../../core/format.ts';
import { goalState } from '../../core/goal.ts';
import { hasGoal } from '../../core/money.ts';
import type { Screen } from '../../core/screen.ts';
import type { Lang } from '../../core/types.ts';
import { askedCopy } from '../../i18n/asked.ts';
import { checkedWords, goalCopy } from '../../i18n/goal.ts';
import { goalPageCopy } from '../../i18n/goalPage.ts';
import { planCopy } from '../../i18n/plan.ts';
import { guessCategory, saidPrices } from '../../services/parse.ts';
import type { World } from './context.ts';
import type { Read } from './phone.ts';
import { reads } from './plainFacts.ts';
import { status } from './tools/status.ts';

/** One part of the goal, when that is what they asked: how much it is, what is saved, the day, or what to put by each month. */

const WALLET = /\b(?:(?:virtual|goal) wallet|in (?:my|the) wallet|wallet balance)\b|(?:वर्चुअल|व्हर्च्युअल|व्हर्चुअल|वर्च्युअल) वॉलेट/i;
const BALANCE = /\bbalance\b|बैलेंस|बॅलन्स|शिल्लक/i;
const HOW_MUCH = /\bhow much\b|\bwhat(?:['’]?s| is| was)\b|\bkitn[aei]\b|\bkiti\b|कितन|किती/i;
const TARGET = /\b(?:target|total goal|goal amount)\b|\bhow (?:big|much) is (?:my|the) goal\b|टार्गेट|(?:लक्ष्य|ध्येय)\S* (?:कितन|किती)|(?:कितन|किती)\S* (?:का|चं|की|ची) (?:लक्ष्य|ध्येय)/i;
const MONTHLY = /\b(?:a|per|every|each) month\b|\bmonthly\b|\b(?:har|dar|mah?ine) ?(?:mahin\w*|ka|ke)\b|हर महीने|महीने (?:का|के|में)|दर महिन|महिन्याला/i;
const WHEN = /\bkitne (?:din|mahin\w*)\b|\bhow (?:many (?:more )?(?:days|weeks|months)|long|soon)\b|\b(?:kab|kadhi)\b|\bwhen\b|कितने (?:दिन|महीन)|कब|किती (?:दिवस|महिन)|कधी/i;
const SAVED = /\b(?:saved|collected|put (?:in|by|away))\b|\b(?:jod\w*|jama|jud\w*|jaml\w*|bacha(?:ya|ye|li\w*)?)\b|जोड़|जोड़|जमा|जमल|जुड़|जुड़|जमवल/i;
const TO_GO = /\b(?:more|left|short|need|remaining|to go|still|aur|baa?ki|kam)\b|और|बाकी|कम|अजून|कमी|चाहिए|हवे|लाग/i;

type Part = 'target' | 'saved' | 'when' | 'pace' | 'to_go';
/** `about` is true when the goal was on the screen just before, so the question needn't name it. */
export function goalPart(heard: string, about: boolean): Part | undefined {
  if (saidPrices(heard).length) return undefined;
  if (TARGET.test(heard) && HOW_MUCH.test(heard) && !TO_GO.test(heard) && !SAVED.test(heard)) return 'target';
  if (!HOW_MUCH.test(heard) && !WHEN.test(heard)) return undefined;
  if (MONTHLY.test(heard) && HOW_MUCH.test(heard)) return 'pace';
  if (WHEN.test(heard)) return about ? 'when' : undefined;
  if (TO_GO.test(heard)) return about ? 'to_go' : undefined;
  return SAVED.test(heard) ? 'saved' : undefined;
}

function goalAnswer(part: Exclude<Part, 'to_go'>, l: World, now: Date, lang: Lang): AskAnswer {
  const copy = askedCopy[lang].goal;
  const g = goalState(l, now);
  const [name, each, on] = [l.goal.name, g.each, farDate(g.arrivesOn ?? g.by, now, lang)];
  const shown = {
    target: { headline: rupees(l.goal.target), after: copy.target(name), text: `${copy.has(g.saved)} ${copy.toGo(g.left)}` },
    saved: { headline: rupees(g.saved), after: copy.saved(name), text: `${copy.toGo(g.left)} ${copy.by(each, on)}` },
    when: { headline: on, after: copy.when(name), text: `${copy.days(g.daysLeft, each)} ${copy.toGo(g.left)}` },
    pace: { headline: rupees(each), after: copy.pace(name, on), text: `${copy.toGo(g.left)}${!g.fits && +g.by > +now && g.monthly > g.each ? ` ${copy.by(Math.round(g.monthly), farDate(g.by, now, lang))}` : ''}` },
  }[part];
  return { ...shown, fraction: g.fraction, tone: 'saved', bar: [{ text: planCopy[lang].bar.saved(g.saved), size: g.saved, is: 'saved' }, { text: planCopy[lang].bar.toGo(g.left), size: g.left, is: 'left' }] };
}

const IF = /\bif\b|\bagar\b|अगर|जर(?=\s)/i;
function paceAnswer(each: number, l: World, now: Date, lang: Lang): AskAnswer {
  const copy = askedCopy[lang].goal;
  const g = goalState(l, now);
  const days = Math.ceil((g.left / each) * (365 / 12));
  const on = farDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days), now, lang);
  return { headline: on, after: copy.when(l.goal.name), text: `${copy.days(days, each)} ${g.arrivesOn ? copy.by(g.each, farDate(g.arrivesOn, now, lang)) : ''}`, fraction: g.fraction, tone: 'saved' };
}
/** `named` says whether their words name the goal. */
export function goalRead(heard: string, named: boolean, last: Screen | undefined, l: World, now: Date, lang: Lang): Read | undefined {
  if (WALLET.test(heard) && (HOW_MUCH.test(heard) || BALANCE.test(heard)) && !saidPrices(heard).length) {
    if (!hasGoal(l.goal)) return { name: 'status', args: { of: 'goal' }, run: (ctx) => status.run({ of: 'goal' } as never, ctx) };
    const g = goalState(l, now);
    return reads('goal', (x) => {
      if (g.checked !== 'now' && l.told?.length) return { headline: checkedWords(g, now, x), after: '', fraction: 0, tone: 'plain', text: '' };
      const copy = goalCopy[x];
      const { took } = goalPageCopy[x];
      const why = g.took && 'cushion' in g.took ? took.cushion : took.other;
      const text = g.checked !== 'now' ? checkedWords(g, now, x) : g.short ? `${why} ${took.back}` : copy.keeps;
      return { headline: copy.page.inWallet(g.wallet), after: '', fraction: 0, tone: 'saved', text };
    }, lang);
  }
  if (!hasGoal(l.goal) || guessCategory(heard, l.categories)) return undefined;
  const lead = last?.looks[0];
  const about = lead?.as === 'route' && lead.route.kind === 'goal' && heard.trim().split(/\s+/).length <= 9;
  if (!named && !about) return undefined;
  // "If I put by 10,000 a month?" is the same goal at another pace.
  const [pace, more] = saidPrices(heard);
  const faster = pace && !more && named && MONTHLY.test(heard) && (WHEN.test(heard) || IF.test(heard)) && !/\byears?\b|\bsaal\b|\binvest\w*|साल|वर्ष/i.test(heard) && pace < l.goal.target;
  const g = goalState(l, now);
  if (faster && g.checked === 'now' && !l.goal.paused && g.left > 0) return reads('goal', (x) => paceAnswer(pace, l, now, x), lang);
  const part = goalPart(heard, about);
  // Without a day it can reach, or with a balance too old to say, the whole answer is the honest one.
  if (!part || g.left <= 0 || l.goal.paused) return undefined;
  const whole = g.checked !== 'now' || (part !== 'target' && (!g.arrivesOn || g.short > 0));
  return part === 'to_go' || whole ? { name: 'status', args: { of: 'goal' }, run: (ctx) => status.run({ of: 'goal' } as never, ctx) } : reads('goal', (x) => goalAnswer(part, l, now, x), lang);
}
