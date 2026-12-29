import { rupees } from '../core/format.ts';
import { mr } from './words.ts';
import { inEvery } from './every.ts';

/**
 * The month as Chanakya tells it. These are the phone's own sentences: plain, true, and good enough to stand alone. The model
 * may only say the same thing more warmly, and `lineHolds` in `brain/story.ts` decides whether it did.
 */
const en = {
  /** The row that opens it. */
  row: (month: string) => `Your ${month} in 30 seconds`,
  rowNote: 'Chanakya tells it, with your own payments',
  nudge: (month: string) => ({ title: `Your ${month}, in 30 seconds`, body: 'Chanakya tells it aloud, with your own payments.' }),
  all: (month: string, count: number, amount: number, soFar: boolean) => (soFar ? `So far in ${month}, ${count} payments have come to ${rupees(amount)}.` : `In ${month}, ${count} payments came to ${rupees(amount)}.`),
  /** `most` is false when what couldn't be placed is larger than anything with a name. `monthly` went out as it does every month, such as rent, and isn't in `amount`. */
  where: (first: string, amount: number, then: string[], most: boolean, monthly: number) => `${most ? `${first} took the most` : `Of what I can name, ${first} took the most`}, ${rupees(amount)}.${then.length ? ` Then ${then.join(' and ')}.` : ''}${monthly ? ` That is besides the ${rupees(monthly)} that goes every month.` : ''}`,
  changed: (by: number, more: boolean, before: string, sameDay: boolean) => `That is ${rupees(by)} ${more ? 'more' : 'less'} than ${before}${sameDay ? ' by the same day' : ''}.`,
  reason: (name: string, by: number, more: boolean, sameDay: boolean) => `${name} alone ${sameDay ? 'is' : 'was'} ${rupees(by)} ${more ? 'more' : 'less'}.`,
  /** A shop that was paid in only one of the two months. `month` is the month without it when the story is of an earlier one. */
  reasonGone: (name: string, by: number, month?: string) => `${rupees(by)} of that is ${name}, which you didn’t visit ${month ? `in ${month}` : 'this time'}.`,
  reasonNew: (name: string, by: number, before: string) => `${rupees(by)} of that is ${name}, which wasn’t there in ${before}.`,
  /** Under the marks that `monthly` is about. */
  monthly: 'Every month',
  /** Short names under the marks, where "Money to people" has no room. */
  short: { people: 'People', bills: 'Bills', health: 'Health', fun: 'Fun', cash: 'Cash', local: 'Shops nearby' } as Record<string, string>,
  wentBack: (name: string, count: number, amount: number) => `You went back to ${name} ${count} times, ${rupees(amount)} in all.`,
  next: (month: string, what: string, keeps: number) => `One thing for ${month}: ${what}. It keeps ${rupees(keeps)} a month.`,
  nextGoal: (month: string, what: string, keeps: number, goal: string, days: number) => `One thing for ${month}: ${what}. It keeps ${rupees(keeps)} a month, and brings ${goal} ${days === 1 ? 'a day' : `${days} days`} closer.`,
  /** Between a title and the line after it. */
  stop: '.',
  /** Under the marks that would be kept. Their amount is in the sentence. */
  kept: 'Kept',
  days: (till: number, month: string) => `1–${till} ${month}`,
  ask: 'Ask Chanakya',
  /** The month to come, laid out as a card with one tap that starts it. */
  plan: (month: string) => ({ label: `Plan ${month}`, ask: `Plan ${month} for me` }),
  question: (what: string) => `How do I start with this next month: ${what}?`,
  close: 'Close',
  sound: (on: boolean): string => (on ? 'Turn the voice off' : 'Turn the voice on'),
  part: (n: number, of: number) => `Part ${n} of ${of}`,
  hint: 'Tap the right side for the next part and the left for the one before. Hold to pause.',
};
export type StoryCopy = typeof en;

const hi: StoryCopy = {
  row: (month) => `आपका ${month}, 30 सेकंड में`,
  rowNote: 'चाणक्य सुनाएगा, आपके अपने पेमेंट के साथ',
  nudge: (month) => ({ title: `आपका ${month}, 30 सेकंड में`, body: 'आपके अपने पेमेंट के साथ, बोलकर सुनिए।' }),
  all: (month, count, amount, soFar) => (soFar ? `${month} में अब तक ${count} पेमेंट हुए, कुल ${rupees(amount)}।` : `${month} में ${count} पेमेंट हुए, कुल ${rupees(amount)}।`),
  where: (first, amount, then, most, monthly) => `${most ? '' : 'जो पहचान में आया, उसमें '}सबसे ज़्यादा ${first}: ${rupees(amount)}।${then.length ? ` उसके बाद ${then.join(' और ')}।` : ''}${monthly ? ` हर महीने जाने वाले ${rupees(monthly)} इससे अलग हैं।` : ''}`,
  changed: (by, more, before, sameDay) => (sameDay ? `यह ${before} की इसी तारीख़ तक के खर्च से ${rupees(by)} ${more ? 'ज़्यादा' : 'कम'} है।` : `यह ${before} से ${rupees(by)} ${more ? 'ज़्यादा' : 'कम'} है।`),
  reason: (name, by, more) => `अकेले ${name} में ${rupees(by)} ${more ? 'ज़्यादा' : 'कम'} गए।`,
  reasonGone: (name, by, month) => `इसमें से ${rupees(by)} ${name} के हैं, जहाँ ${month ? `${month} में` : 'इस बार'} जाना नहीं हुआ।`,
  reasonNew: (name, by, before) => `इसमें से ${rupees(by)} ${name} के हैं, जो ${before} में नहीं था।`,
  monthly: 'हर महीने',
  short: { people: 'लोग', bills: 'बिल', health: 'सेहत', fun: 'मनोरंजन', cash: 'कैश', local: 'आस-पास की दुकानें' },
  wentBack: (name, count, amount) => `${name} पर ${count} बार पेमेंट हुआ, कुल ${rupees(amount)}।`,
  next: (month, what, keeps) => `${month} के लिए एक बात: ${what}। इससे महीने के ${rupees(keeps)} बचेंगे।`,
  nextGoal: (month, what, keeps, goal, days) => `${month} के लिए एक बात: ${what}। इससे महीने के ${rupees(keeps)} बचेंगे, और ${goal} ${days} दिन करीब आएगा।`,
  stop: '।',
  kept: 'बचेंगे',
  days: (till, month) => `1–${till} ${month}`,
  ask: 'चाणक्य से पूछें',
  plan: (month) => ({ label: `${month} का प्लान बनाएँ`, ask: `मेरे लिए ${month} का प्लान बनाइए` }),
  question: (what) => `अगले महीने यह कैसे शुरू करूँ: ${what}?`,
  close: 'बंद करें',
  sound: (on) => (on ? 'आवाज़ बंद करें' : 'आवाज़ चालू करें'),
  part: (n, of) => `${of} में से हिस्सा ${n}`,
  hint: 'अगले हिस्से के लिए दाईं ओर टैप करें, पिछले के लिए बाईं ओर। रोकने के लिए दबाकर रखें।',
};

const mrCopy: StoryCopy = {
  row: (month) => `तुमचा ${month}, 30 सेकंदांत`,
  rowNote: 'चाणक्य सांगेल, तुमच्याच पेमेंटसह',
  nudge: (month) => ({ title: `तुमचा ${month}, 30 सेकंदांत`, body: 'तुमच्याच पेमेंटसह, बोलून ऐका.' }),
  all: (month, count, amount, soFar) => (soFar ? `${mr(month, 'मध्ये')} आतापर्यंत ${count === 1 ? '1 पेमेंट झालं' : `${count} पेमेंट्स झाली`}, एकूण ${rupees(amount)}.` : `${mr(month, 'मध्ये')} ${count === 1 ? '1 पेमेंट झालं' : `${count} पेमेंट्स झाली`}, एकूण ${rupees(amount)}.`),
  where: (first, amount, then, most, monthly) => `${most ? '' : 'जे ओळखता आलं, त्यात '}सगळ्यात जास्त ${first}: ${rupees(amount)}.${then.length ? ` त्यानंतर ${then.join(' आणि ')}.` : ''}${monthly ? ` दर महिन्याला जाणारे ${rupees(monthly)} यापेक्षा वेगळे आहेत.` : ''}`,
  changed: (by, more, before, sameDay) => (sameDay ? `हे ${mr(before, 'च्या')} याच तारखेपर्यंतच्या खर्चापेक्षा ${rupees(by)} ${more ? 'जास्त' : 'कमी'} आहे.` : `हे ${mr(before, 'पेक्षा')} ${rupees(by)} ${more ? 'जास्त' : 'कमी'} आहे.`),
  reason: (name, by, more) => `एकट्या ${mr(name, 'वर')} ${rupees(by)} ${more ? 'जास्त' : 'कमी'} गेले.`,
  reasonGone: (name, by, month) => `त्यातले ${rupees(by)} ${mr(name, 'चे')} आहेत, जिथे ${month ? mr(month, 'मध्ये') : 'या वेळी'} जाणं झालं नाही.`,
  reasonNew: (name, by, before) => `त्यातले ${rupees(by)} ${mr(name, 'चे')} आहेत, जे ${mr(before, 'मध्ये')} नव्हतं.`,
  monthly: 'दर महिन्याला',
  short: { people: 'लोक', bills: 'बिलं', health: 'आरोग्य', fun: 'करमणूक', cash: 'कॅश', local: 'जवळची दुकानं' },
  wentBack: (name, count, amount) => `${mr(name, 'वर')} ${count} वेळा पेमेंट झालं, एकूण ${rupees(amount)}.`,
  next: (month, what, keeps) => `${mr(month, 'साठी')} एक गोष्ट: ${what}. यामुळे महिन्याला ${rupees(keeps)} वाचतील.`,
  nextGoal: (month, what, keeps, goal, days) => `${mr(month, 'साठी')} एक गोष्ट: ${what}. यामुळे महिन्याला ${rupees(keeps)} वाचतील, आणि ${goal} ${days} दिवस जवळ येईल.`,
  stop: '.',
  kept: 'वाचतील',
  days: (till, month) => `1–${till} ${month}`,
  ask: 'चाणक्यला विचारा',
  plan: (month) => ({ label: `${mr(month, 'चा')} प्लॅन करा`, ask: `माझ्यासाठी ${mr(month, 'चा')} प्लॅन करा` }),
  question: (what) => `पुढच्या महिन्यात हे कसं सुरू करू: ${what}?`,
  close: 'बंद करा',
  sound: (on) => (on ? 'आवाज बंद करा' : 'आवाज सुरू करा'),
  part: (n, of) => `${of} पैकी भाग ${n}`,
  hint: 'पुढच्या भागासाठी उजवीकडे टॅप करा, मागच्यासाठी डावीकडे. थांबवायला दाबून धरा.',
};

export const storyCopy = inEvery<StoryCopy>('storyCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy });
