import { count } from '../core/format.ts';
import { mr } from './words.ts';
import { inEvery } from './every.ts';

const en = {
  start: 'Tap to start', ask: 'Ask SpendIQ',
  pin: { title: 'Add to home screen', note: 'See what is left without opening SpendIQ.' },
  /** Beside the amount. */
  over: 'over this month',
  plan: (item: string) => `for ${item} today`, counted: 'Already in your budget',
  kept: (n: string) => `You kept ${n}`, saved: 'kept', stays: 'Still in your budget',
  sooner: (goal: string, days: number) => days ? `Added, and ${goal} comes ${count(days, 'day')} sooner` : `In your wallet for ${goal}`,
};

export const widgetCopy = inEvery<typeof en>('widgetCopy', {
  'en-IN': en,
  'hi-IN': {
    start: 'शुरू करने के लिए टैप करें', ask: 'SpendIQ से पूछें',
    pin: { title: 'होम स्क्रीन पर जोड़ें', note: 'SpendIQ खोले बिना देखें कि कितना बाकी है।' },
    over: 'इस महीने ज़्यादा',
    plan: (item) => `आज ${item} के लिए`, counted: 'बजट में पहले से है',
    kept: (n) => `आपने ${n} बचाए`, saved: 'बचाए', stays: 'अभी भी आपके बजट में हैं',
    sooner: (goal, days) => days ? `${goal} अब ${days} दिन पहले` : `${goal} के लिए वॉलेट में हैं`,
  },
  'mr-IN': {
    start: 'सुरू करण्यासाठी टॅप करा', ask: 'SpendIQ ला विचारा',
    pin: { title: 'होम स्क्रीनवर जोडा', note: 'SpendIQ न उघडता किती बाकी आहेत ते पाहा.' },
    over: 'या महिन्यात जास्त',
    plan: (item) => `आज ${mr(item, 'साठी')}`, counted: 'बजेटमध्ये आधीच धरलंय',
    kept: (n) => `तुम्ही ${n} वाचवले`, saved: 'वाचवले', stays: 'अजूनही तुमच्या बजेटमध्ये आहेत',
    sooner: (goal, days) => days ? `${goal} आता ${days} दिवस आधी` : `${mr(goal, 'साठी')} वॉलेटमध्ये आहेत`,
  },
});
