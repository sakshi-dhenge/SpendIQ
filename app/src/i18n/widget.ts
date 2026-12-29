import { count, rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';
import { mr } from './words.ts';

const en = {
  start: 'Tap to start', ask: 'Ask SpendIQ', notNow: 'Not now',
  pin: { title: 'Add to home screen', note: 'See what is left without opening SpendIQ.' },
  /** Beside the amount. */
  over: 'over this month',
  plan: (item: string) => `for ${item} today`, counted: 'Already in your budget',
  kept: (n: number) => `You kept ${rupees(n)}`, saved: 'kept', stays: 'Still in your budget',
  sooner: (goal: string, days: number) => days ? `${goal} comes ${count(days, 'day')} sooner` : `Closer to ${goal}`,
};

export const widgetCopy: Record<Lang, typeof en> = {
  'en-IN': en,
  'hi-IN': {
    start: 'शुरू करने के लिए टैप करें', ask: 'SpendIQ से पूछें', notNow: 'अभी नहीं',
    pin: { title: 'होम स्क्रीन पर जोड़ें', note: 'SpendIQ खोले बिना देखें कि कितना बाकी है।' },
    over: 'इस महीने ज़्यादा',
    plan: (item) => `आज ${item} के लिए`, counted: 'बजट में पहले से है',
    kept: (n) => `आपने ${rupees(n)} बचाए`, saved: 'बचाए', stays: 'अभी भी आपके बजट में हैं',
    sooner: (goal, days) => days ? `${goal} अब ${days} दिन पहले` : `${goal} अब और क़रीब है`,
  },
  'mr-IN': {
    start: 'सुरू करण्यासाठी टॅप करा', ask: 'SpendIQ ला विचारा', notNow: 'आत्ता नको',
    pin: { title: 'होम स्क्रीनवर जोडा', note: 'SpendIQ न उघडता किती बाकी आहेत ते पाहा.' },
    over: 'या महिन्यात जास्त',
    plan: (item) => `आज ${mr(item, 'साठी')}`, counted: 'बजेटमध्ये आधीच धरलंय',
    kept: (n) => `तुम्ही ${rupees(n)} वाचवले`, saved: 'वाचवले', stays: 'अजूनही तुमच्या बजेटमध्ये आहेत',
    sooner: (goal, days) => days ? `${goal} आता ${days} दिवस आधी` : `${goal} आता आणखी जवळ आहे`,
  },
};
