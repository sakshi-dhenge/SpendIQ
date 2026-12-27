import { count, rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';
import { mr } from './words.ts';

const en = {
  start: 'Tap to start', ask: 'Ask SpendIQ', notNow: 'Not now',
  pin: { title: 'Add to home screen', note: 'See today’s money without opening SpendIQ.' },
  by: (day: string) => `You, on ${day}`,
  budget: (amount: number, what: string) => `${rupees(amount)} ${what} today`,
  plan: (item: string) => `for ${item} today`, enjoy: 'Already counted, so enjoy it',
  kept: (n: number) => `You kept ${rupees(n)}`, saved: 'kept', stays: 'Still in your budget',
  sooner: (goal: string, days: number) => days ? `${goal} comes ${count(days, 'day')} sooner` : `Closer to ${goal}`,
};

export const widgetCopy: Record<Lang, typeof en> = {
  'en-IN': en,
  'hi-IN': {
    start: 'शुरू करने के लिए टैप करें', ask: 'SpendIQ से पूछें', notNow: 'अभी नहीं',
    pin: { title: 'होम स्क्रीन पर जोड़ें', note: 'SpendIQ खोले बिना देखें कि आज के लिए कितना है।' },
    by: (day) => `${day} को आपने कहा था`,
    budget: (amount, what) => `आज ${what} ${rupees(amount)}`,
    plan: (item) => `आज ${item} के लिए`, enjoy: 'हिसाब में पहले से है, मज़े करें',
    kept: (n) => `आपने ${rupees(n)} बचाए`, saved: 'बचाए', stays: 'अभी भी आपके बजट में हैं',
    sooner: (goal, days) => days ? `${goal} अब ${days} दिन पहले` : `${goal} अब और क़रीब है`,
  },
  'mr-IN': {
    start: 'सुरू करण्यासाठी टॅप करा', ask: 'SpendIQ ला विचारा', notNow: 'आत्ता नको',
    pin: { title: 'होम स्क्रीनवर जोडा', note: 'SpendIQ न उघडता आजसाठी किती आहेत ते पाहा.' },
    by: (day) => `${day}ी तुम्ही म्हणालात`,
    budget: (amount, what) => `आज ${what} ${rupees(amount)}`,
    plan: (item) => `आज ${mr(item, 'साठी')}`, enjoy: 'हिशोबात आधीच धरलंय, मजा करा',
    kept: (n) => `तुम्ही ${rupees(n)} वाचवले`, saved: 'वाचवले', stays: 'अजूनही तुमच्या बजेटमध्ये आहेत',
    sooner: (goal, days) => days ? `${goal} आता ${days} दिवस आधी` : `${goal} आता आणखी जवळ आहे`,
  },
};
