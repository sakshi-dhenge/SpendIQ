import { rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';
import { mr, type CategoryWords as W } from './words.ts';

/** Short questions about the one goal, one payment, or a little more to keep this month: each answered with the part that was asked. */
const en = {
  goal: {
    target: (name: string) => `is the goal for ${name}`, saved: (name: string) => `saved for ${name} so far`, when: (name: string) => `is when ${name} is fully saved`, pace: (name: string, date: string) => `a month gets you to ${name} by ${date}`,
    toGo: (n: number) => `${rupees(n)} is still to save.`, has: (n: number) => `${rupees(n)} is saved so far.`, by: (n: number, date: string) => `${rupees(n)} a month gets you there by ${date}.`, days: (days: number, n: number) => `That is ${days} days from now, at ${rupees(n)} a month.`,
  },
  keep: {
    from: (n: number, w: W) => `${rupees(n)} can come from ${w.inline}.`, fromText: (left: number, till: string, stays: number, w: W) => (stays ? `${rupees(left)} is left there ${till}, so ${rupees(stays)} stays ${w.for}.` : `That is all that is left there ${till}.`),
    few: (n: number) => `${rupees(n)} can come from more than one budget.`, line: (name: string, n: number, left: number) => `${name}: ${rupees(n)} of the ${rupees(left)} left`,
    most: (n: number) => `${rupees(n)} is the most your budgets can give this month.`, mostText: (short: number) => `That is ${rupees(short)} less than you want to keep.`,
    not: (w: W) => `Not from ${w.inline} alone.`, notText: (left: number, short: number, w: W) => `${rupees(left)} is left ${w.for}, ${rupees(short)} less than you want to keep.`, rest: (w: W, left: number) => `The rest can come from ${w.inline}, where ${rupees(left)} is left.`,
  },
  due: { after: (card: string) => `is the last day to pay your ${card} bill`, text: (n: number, least?: number) => `${rupees(n)} is due.${least ? ` The minimum is ${rupees(least)}.` : ''}` },
  minimum: { after: (card: string) => `of the bill would still be owed on your ${card}`, text: (least: number, on: string) => `The minimum is ${rupees(least)}, by ${on}. Paying only that adds interest on everything left. The bank’s message doesn’t say how much.` },
  paidWith: { card: (card: string) => `You used your ${card}.`, bank: (bank: string) => `It left your ${bank} account.`, unknown: 'The bank’s message didn’t say which one.', row: (name: string, n: number, on: string) => `${name}, ${rupees(n)}, on ${on}.`, line: (from: string, n: number) => `${from}: ${rupees(n)}` },
  topOne: (name: string, n: number, on: string) => `**${rupees(n)}** was the largest: ${name}, on ${on}.`,
  thisOne: (name: string, n: number, on: string) => `**${rupees(n)}** at ${name}, on ${on}.`,
  skipped: { line: (what: string, n: number) => `Skipped ${what}, ${rupees(n)}`, note: (all: number, left: string) => `Nothing is counted as spent. ${left ? `${left} ` : ''}You’ve kept ${rupees(all)} this month by skipping.` },
  back: 'The others owe you',
  inYear: 'You would keep in a year',
  sum: 'That comes to',
  under: (what: string, w: W) => `${what} is in ${w.inline}. To change it, say “move it to shopping”.`,
  noBudget: (what: string) => `${what} is in none of your budgets, so it takes nothing from them. It still counts in the month’s total. To change that, say “move it to shopping”.`,
};
type Copy = typeof en;
const hi: Copy = {
  goal: {
    target: (name) => `${name} का पूरा लक्ष्य है`, saved: (name) => `${name} के लिए अब तक जुड़े हैं`, when: (name) => `तक ${name} के पैसे पूरे हो जाएँगे`, pace: (name, date) => `महीने के जोड़ें तो ${name} ${date} तक पूरा`,
    toGo: (n) => `${rupees(n)} और जोड़ने हैं।`, has: (n) => `अब तक ${rupees(n)} जुड़े हैं।`, by: (n, date) => `महीने के ${rupees(n)} जोड़ें तो ${date} तक पूरा।`, days: (days, n) => `यानी ${days} दिन और, महीने के ${rupees(n)} के हिसाब से।`,
  },
  keep: {
    from: (n, w) => `${rupees(n)} ${w.budgetOf} से निकल सकते हैं।`, fromText: (left, till, stays, w) => (stays ? `वहाँ ${till} ${rupees(left)} बाकी हैं, तो ${w.for} ${rupees(stays)} बचेंगे।` : `वहाँ ${till} इतने ही बाकी हैं।`),
    few: (n) => `${rupees(n)} एक से ज़्यादा बजट से निकल सकते हैं।`, line: (name, n, left) => `${name}: बाकी ${rupees(left)} में से ${rupees(n)}`,
    most: (n) => `इस महीने बजट से ज़्यादा से ज़्यादा ${rupees(n)} निकल सकते हैं।`, mostText: (short) => `जितना आप बचाना चाहते हैं, उससे ${rupees(short)} कम।`,
    not: (w) => `सिर्फ़ ${w.budgetOf} से नहीं होगा।`, notText: (left, short, w) => `${w.for} ${rupees(left)} बाकी हैं, यानी ${rupees(short)} कम पड़ेंगे।`, rest: (w, left) => `बाकी ${w.budgetOf} से निकल सकते हैं, वहाँ ${rupees(left)} हैं।`,
  },
  due: { after: (card) => `${card} का बिल भरने की आखिरी तारीख है`, text: (n, least) => `${rupees(n)} भरने हैं।${least ? ` मिनिमम ${rupees(least)} है।` : ''}` },
  minimum: { after: (card) => `${card} के बिल में से फिर भी बाकी रहेंगे`, text: (least, on) => `मिनिमम ${rupees(least)} है, ${on} तक। सिर्फ़ उतना भरने पर बाकी पैसों पर ब्याज लगता है। कितना लगेगा, यह बैंक के मैसेज में नहीं लिखा।` },
  paidWith: { card: (card) => `${card} से दिए थे।`, bank: (bank) => `${bank} के अकाउंट से गए थे।`, unknown: 'बैंक के मैसेज में यह नहीं लिखा था।', row: (name, n, on) => `${name}, ${rupees(n)}, ${on} को।`, line: (from, n) => `${from}: ${rupees(n)}` },
  topOne: (name, n, on) => `सबसे बड़ा **${rupees(n)}** का था: ${name}, ${on} को।`,
  thisOne: (name, n, on) => `**${rupees(n)}**, ${name} पर, ${on} को।`,
  skipped: { line: (what, n) => `${what} नहीं लिया, ${rupees(n)} बचे`, note: (all, left) => `खर्च में कुछ नहीं जोड़ा। ${left ? `${left} ` : ''}इस महीने छोड़कर ${rupees(all)} बचाए हैं।` },
  back: 'बाकी लोगों से मिलेंगे',
  inYear: 'साल भर में बचेंगे',
  sum: 'यह हुआ',
  under: (what, w) => `${what} ${w.budgetOf} में है। बदलना हो तो कहिए “इसे शॉपिंग में डाल दो”।`,
  noBudget: (what) => `${what} किसी बजट में नहीं है, इसलिए किसी बजट से कुछ नहीं घटा। महीने के कुल खर्च में वह गिना जाता है। बदलना हो तो कहिए “इसे शॉपिंग में डाल दो”।`,
};
const mrCopy: Copy = {
  goal: {
    target: (name) => `${mr(name, 'चं')} पूर्ण ध्येय आहे`, saved: (name) => `${mr(name, 'साठी')} आतापर्यंत जमलेत`, when: (name) => `पर्यंत ${mr(name, 'चे')} पैसे पूर्ण जमतील`, pace: (name, date) => `महिन्याला जमवले तर ${name} ${mr(date, 'पर्यंत')} पूर्ण`,
    toGo: (n) => `अजून ${rupees(n)} जमवायचेत.`, has: (n) => `आतापर्यंत ${rupees(n)} जमलेत.`, by: (n, date) => `महिन्याला ${rupees(n)} जमवले तर ${mr(date, 'पर्यंत')} पोहोचाल.`, days: (days, n) => `म्हणजे अजून ${days} दिवस, महिन्याला ${rupees(n)} जमवले तर.`,
  },
  keep: {
    from: (n, w) => `${rupees(n)} ${w.budgetOf}मधून काढता येतील.`, fromText: (left, till, stays, w) => (stays ? `तिथे ${till} ${rupees(left)} बाकी आहेत, म्हणजे ${w.for} ${rupees(stays)} उरतील.` : `तिथे ${till} एवढेच बाकी आहेत.`),
    few: (n) => `${rupees(n)} एकापेक्षा जास्त बजेटमधून काढता येतील.`, line: (name, n, left) => `${name}: बाकी ${rupees(left)} पैकी ${rupees(n)}`,
    most: (n) => `या महिन्यात बजेटमधून जास्तीत जास्त ${rupees(n)} काढता येतील.`, mostText: (short) => `तुम्हाला वाचवायचेत त्यापेक्षा ${rupees(short)} कमी.`,
    not: (w) => `फक्त ${w.budgetOf}मधून होणार नाही.`, notText: (left, short, w) => `${w.for} ${rupees(left)} बाकी आहेत, म्हणजे ${rupees(short)} कमी पडतील.`, rest: (w, left) => `बाकीचे ${w.budgetOf}मधून काढता येतील, तिथे ${rupees(left)} आहेत.`,
  },
  due: { after: (card) => `ही ${mr(card, 'चं')} बिल भरायची शेवटची तारीख आहे`, text: (n, least) => `${rupees(n)} भरायचे आहेत.${least ? ` मिनिमम ${rupees(least)} आहे.` : ''}` },
  minimum: { after: (card) => `${mr(card, 'च्या')} बिलातले तरीही बाकी राहतील`, text: (least, on) => `मिनिमम ${rupees(least)} आहे, ${mr(on, 'पर्यंत')}. फक्त तेवढं भरलं तर उरलेल्या पैशांवर व्याज लागतं. किती लागेल ते बँकेच्या मेसेजमध्ये नाही.` },
  paidWith: { card: (card) => `${mr(card, 'ने')} दिले होते.`, bank: (bank) => `${mr(bank, 'च्या')} खात्यातून गेले.`, unknown: 'बँकेच्या मेसेजमध्ये हे लिहिलं नव्हतं.', row: (name, n, on) => `${name}, ${rupees(n)}, ${mr(on, 'ला')}.`, line: (from, n) => `${from}: ${rupees(n)}` },
  topOne: (name, n, on) => `सगळ्यात मोठं **${rupees(n)}** चं होतं: ${name}, ${mr(on, 'ला')}.`,
  thisOne: (name, n, on) => `**${rupees(n)}**, ${mr(name, 'वर')}, ${mr(on, 'ला')}.`,
  skipped: { line: (what, n) => `${what} घेतलं नाही, ${rupees(n)} वाचले`, note: (all, left) => `खर्चात काही जोडलं नाही. ${left ? `${left} ` : ''}या महिन्यात न घेऊन ${rupees(all)} वाचवलेत.` },
  back: 'बाकीच्यांकडून येतील',
  inYear: 'वर्षभरात वाचतील',
  sum: 'हे झाले',
  under: (what, w) => `${what} ${w.budgetOf}मध्ये आहे. बदलायचं असेल तर म्हणा “ते शॉपिंगमध्ये टाक”.`,
  noBudget: (what) => `${what} कोणत्याही बजेटमध्ये नाही, त्यामुळे कोणत्याही बजेटमधून काही कमी झालं नाही. महिन्याच्या एकूण खर्चात ते धरलं जातं. बदलायचं असेल तर म्हणा “ते शॉपिंगमध्ये टाक”.`,
};
export const askedCopy: Record<Lang, Copy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy };
