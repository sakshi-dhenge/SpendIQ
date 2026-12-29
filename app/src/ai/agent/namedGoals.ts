import { rupees } from '../../core/format.ts';
import type { AskAnswer } from '../../core/ask.ts';
import { goalsNow } from '../../core/goal.ts';
import { goalsOf } from '../../core/money.ts';
import type { Goal, Lang } from '../../core/types.ts';
import { confirmedCopy } from '../../i18n/confirmed.ts';
import { planCopy } from '../../i18n/plan.ts';
import { goalPageCopy } from '../../i18n/goalPage.ts';
import { monthlyCopy } from '../../i18n/monthly.ts';
import { saidPrices } from '../../services/parse.ts';
import type { World } from './context.ts';

const KINDS = [
  /\b(?:emergenc(?:y|ies)|aapat\w*|apat\w*)\b|आपात|आपत्|आणीबाणी|इमरजेंसी|इमरजन्सी|इमर्जन्सी|इमर्जेंसी|इमर्जन्सि/u,
  /\b(?:trip|holiday|vacation|travel|yatra|sahal|safar|ghoom\w*)\b|ट्रिप|प्रवास|सहल|यात्रा|घूम|छुट्ट/u,
  /\b(?:phone|iphone|smartphone|mobile|fon)\b|फोन|मोबाइल|मोबाईल/u,
  /\b(?:wedding|marriage|sha+di|lagna?)\b|शादी|विवाह|लग्न/u,
  /\b(?:fees?|tuition|school|education|padhai)\b|(?<![\p{L}\p{M}])फी|शाळ|स्कूल|शिक्षण|पढ़ाई/u,
];
const SAVING = /\b(?:saved|saving[s]?|progress|goals?|target|wallet|collected|put aside|set aside|how far|bacha\w*|jama|jod\w*|lakshya|dhyey)\b|बचत|बचा|जमा|जुड़|जोड़|साठव|जमल|जमव|वाचव|लक्ष्य|ध्येय|गोल/u;
const OTHER = /\b(?:bought|spent|spend|cost|price|bill|emi|paid|should|would|could|if|afford|buy|skip|define|means?|definition|recommend|set a|create|change|cancel|how to|chahiye|gift|shagun|aaher|kharch\w*)\b|ईएमआई|ईएमआय|शगुन|आहेर|खर्च|खरीद|विकत|किंमत|कीमत|चाहिए|पाहिजे|अगर|म्हणजे/u;
const clean = (s: string) => s.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();

/** A name beats a shared kind. Two trips without a name are both shown, never just the selected one. */
export function goalsAsked(heard: string, l: World): Goal[] | undefined {
  const text = clean(heard);
  const all = goalsOf(l);
  if (!text || !all.length || OTHER.test(text) || saidPrices(heard).length) return;
  if (/\bgoals\b|मेरे (?:सभी )?लक्ष्य|मेरी बचत के लक्ष्य|माझी (?:सगळी )?ध्येय|सर्व ध्येय|दोन्ही ध्येय|दोनों लक्ष्य/u.test(text)) return all;
  const has = (name: string) => !!name && (' ' + text + ' ').includes(' ' + name + ' ');
  const exact = all.filter((g) => has(clean(g.name)));
  const saving = SAVING.test(text);
  if (!saving && !exact.length && text.split(' ').length > 5) return;
  if (/\b(?:what is an?|explain|meaning of)\b/.test(text)) return;
  if (exact.length) return exact;
  const byName = all.filter((g) => clean(g.name).split(' ').some((w) => w.length >= 3 && !/^(?:new|the|for|money|fund|my|our|goal)$/.test(w) && !KINDS.some((k) => k.test(w)) && has(w)));
  if (byName.length) return byName;
  const kind = KINDS.find((k) => k.test(text));
  if (!kind || (!saving && !/^(?:and |what about |my |for |aur |और |आणि )/.test(text) && text.split(' ').length > 2)) return;
  const matches = all.filter((g) => kind.test(clean(g.name)));
  return matches.length || saving ? matches : undefined;
}

/** The answer and the model's brief can focus on a goal without changing the one picked on the phone. */
export function focusGoal(l: World, goal?: Goal): World {
  if (!goal || goal === l.goal) return l;
  return { ...l, goal, otherGoals: goalsOf(l).filter((g) => g !== goal) };
}

export function goalProgress(goals: Goal[], l: World, now: Date, lang: Lang): AskAnswer {
  const rows = goalsNow(l, now).filter(({ goal }) => goals.includes(goal));
  if (rows.length === 1) {
    const [{ goal, g }] = rows;
    const copy = goalPageCopy[lang];
    const bar = planCopy[lang].bar;
    return {
      headline: rupees(g.saved), after: confirmedCopy[lang].saved(goal.name, goal.target), fraction: g.fraction, tone: 'saved',
      text: g.left ? copy.left(g.left) : copy.full,
      bar: [{ text: bar.saved(g.saved), size: g.saved, is: 'saved' }, { text: bar.toGo(g.left), size: g.left, is: 'left' }],
    };
  }
  const [headline, ...lines] = rows.map(({ goal, g }) => goal.name + ': ' + goalPageCopy[lang].line(g.saved, goal.target));
  return { headline: headline ?? monthlyCopy[lang].unsure, after: '', text: '', lines, fraction: 0, tone: 'plain' };
}
