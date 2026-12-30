import { answer } from '../../core/ask.ts';
import { monthName, rupees } from '../../core/format.ts';
import { skipsIn, sumOf } from '../../core/skips.ts';
import type { Lang } from '../../core/types.ts';
import { pastIn } from '../../core/when.ts';
import { monthlyCopy } from '../../i18n/monthly.ts';
import { skipAmount, skipsCopy } from '../../i18n/skips.ts';
import { guessCategory, saidPrices } from '../../services/parse.ts';
import type { World } from './context.ts';
import { aloud, answerCard } from './tools/status.ts';
import { STILL } from './facts.ts';
import { phoneReads, type Read } from './phone.ts';
import { dueBy, reads, skippedAnswer } from './plainFacts.ts';
import { whatIfIn } from './whatIf.ts';

const REGULAR = /\b(?:regular|recurring|repeat(?:ing)?|monthly) (?:payments?|charges?|debits?|expenses?|outgoings?)\b|\b(?:payments?|charges?) (?:that )?(?:repeat|recur)\b|(?:नियमित|हर महीने|दर महिन्याला|रिकरिंग) (?:के |होणारे |होने वाले )?(?:पेमेंट|भुगतान|व्यवहार)|\b(?:har|dar) mahin\w* (?:ke )?payments?\b/i;
const SKIPS = /\bskip(?:s|ped|ping)?\b|\bchh?od[aei]\b|स्किप|छोड[़]?[ाेी]|सोडल/i;
const COUNT = /\bhow many\b|\b(?:kitn[ei]|kiti) (?:baar|bar|vela|skips?)\b|कितन[ेी] (?:बार|खरीद|स्किप)|किती (?:वेळा|खरेदी|स्किप)/i;
const SPEND_TODAY = /\b(?:can|could|should|may) (?:i|we) (?:still )?spend\b.*\btoday\b/i;
const WOULD = /\b(?:if|should|would|could|will|agar)\b|अगर|यदि|जर/i;
const DAILY = /\bhow much (?:can|could|may|should) (?:i|we) spend (?:in a|per|each) day\b|\bhow much (?:do (?:i|we) have |is )?left (?:to spend )?today\b|\b(?:max(?:imum)?|how much) (?:that )?(?:i|we) can spend today\b|\b(?:daily|today['’]?s|aaj (?:ki|ka)|roz (?:ki|ka)) (?:spending |spend |kharch (?:ki |ka )?)?(?:limit|budget)\b|(?:आज|रोज|हर दिन|दैनिक).*(?:सीमा|मर्यादा|लिमिट|बजट|बजेट)/i;
const UPCOMING = /\b(?:(?:bills?|payments?) (?:are |is )?(?:due|coming|next)|(?:upcoming|next|due) (?:bills?|payments?)|bills? kab)\b|(?:बिल.*(?:कब|कधी|देय|बाकी)|(?:अगल|पुढच).*बिल)/i;

/** A question that names its own figure starts over. An empty list means a figure we cannot give. */
export function monthlyRead(heard: string, l: World, now: Date, lang: Lang): Read[] | undefined {
  const budget = guessCategory(heard, l.categories);
  const today = SPEND_TODAY.test(heard) && !budget;
  if (!today && saidPrices(heard).length) return;
  if (SKIPS.test(heard) && /\b(?:how (?:much|many)|kitn\w*|kiti|my skips)\b|कितन|किती/i.test(heard)) {
    const { period, span } = pastIn(heard, now);
    if (WOULD.test(heard)) return whatIfIn(heard, l) ? undefined : [];
    if (span || (period && period !== 'this_month')) return [];
    // “किती खरेदी” counts purchases across budgets. “खरेदीवर” names the shopping budget.
    if (budget && !/किती खरेदी(?![\p{L}\p{M}])/u.test(heard)) return [reads('saved', (x) => skippedAnswer(budget, l, now, x), lang)];
    const sum = sumOf(skipsIn(l.skips, now));
    return [reads('saved', (x) => {
      const say = skipsCopy[x];
      const month = monthName(now, x);
      const count = sum.count ? say.inMonth(sum.count, month) : say.none(month);
      if (COUNT.test(heard)) return { fraction: 0, tone: 'saved', headline: count, after: '', text: sum.amount ? say.together(skipAmount(x, sum)) : '' };
      return sum.amount ? { fraction: 0, tone: 'saved', headline: rupees(sum.amount), after: say.beside[sum.how], text: count }
        : { fraction: 0, tone: 'plain', headline: count, after: '', text: '' };
    }, lang)];
  }
  if (REGULAR.test(heard) && !/\b(?:cancel|stop|due|next|paid)\b|बंद|अगल|पुढच/i.test(heard)) {
    const { period, span } = pastIn(heard, now);
    if (span || (period && period !== 'this_month')) return [];
    return phoneReads({ looks: [{ as: 'repeats' }] }, heard);
  }
  if (UPCOMING.test(heard) && !dueBy(heard, now) && !/\b(?:card|credit|rent|emi|before|biggest|largest)\b|कार्ड|किराय|भाड|पहले|आधी/i.test(heard)) return phoneReads({ looks: [{ as: 'route', route: { kind: 'next_debit' } }] }, heard);
  if (today || DAILY.test(heard) || (STILL.test(heard) && /\b(?:today|aaj)\b|आज/i.test(heard))) {
    const route = budget ? { kind: 'category_left' as const, categoryId: budget } : { kind: 'today' as const };
    const args = budget ? { of: 'budget', budget } : { of: 'left' };
    return [{ name: 'status', args, worked: true, run: async (ctx) => {
      const text = monthlyCopy['en-IN'].noDaily + ' ' + aloud(answer(route, l, now, 'en-IN'));
      const made = answerCard(answer(route, l, now, lang), text, ctx);
      return { ...made, say: monthlyCopy[lang].noDaily + ' ' + made.say };
    } }];
  }
}
