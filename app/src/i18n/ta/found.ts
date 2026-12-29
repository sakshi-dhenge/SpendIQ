import type { askCopy as Ask, foundCopy as Copy, foundKinds as Kinds, foundLines as Lines, foundTimes as Times } from '../found.ts';

export const foundCopy: (typeof Copy)['en-IN'] = { noticed: 'சாணக்யா கவனித்தது', options: 'விருப்பங்கள்', dismiss: 'பயனில்லை', quiet: 'இதைப் பற்றி இனி சொல்ல மாட்டேன்', payments: 'இந்த பேமெண்ட்கள்' };

export const askCopy: (typeof Ask)['en-IN'] = {
  where: (c) => `இந்த மாதம் ${c.on} எங்கெல்லாம் செலவானது?`, less: (c) => `${c.on} எப்படிக் குறைவாகச் செலவு செய்வது?`, versus: (c) => `போன மாதத்தோடு பார்த்தால் ${c.on} எவ்வளவு செலவானது?`,
  shop: (name) => `இந்த மாதம் ${name}-ல் எவ்வளவு செலவானது?`, bill: 'என் கார்டு பில் எப்போது கட்ட வேண்டும்?', plans: 'எந்தெந்த சப்ஸ்கிரிப்ஷனுக்குப் பணம் கட்டுகிறேன்?',
};

export const foundKinds: (typeof Kinds)['en-IN'] = { food_app: 'ஃபுட் டெலிவரி', eating_out: 'வெளியே சாப்பிடுவது', quick: 'மளிகை டெலிவரி', grocery: 'மளிகைக் கடை', cab: 'கேப்', travel: 'பயணம்', fuel: 'பெட்ரோல், டீசல்', online: 'ஆன்லைன் ஷாப்பிங்', store: 'கடையில் ஷாப்பிங்', fun: 'பொழுதுபோக்கு' };

export const foundTimes: (typeof Times)['en-IN'] = { morning: 'காலையில்', afternoon: 'மதியம்', evening: 'மாலையில்', night: 'இரவில்', weekends: 'சனி, ஞாயிறு', weekdays: 'திங்கள் முதல் வெள்ளி வரை' };

const hours = { morning: 'காலை 5 முதல் மதியம் 12 வரை', afternoon: 'மதியம் 12 முதல் மாலை 5 வரை', evening: 'மாலை 5 முதல் இரவு 9 வரை', night: 'இரவு 9 முதல் காலை 5 வரை', weekdays: 'திங்கள் முதல் வெள்ளி வரை', weekends: 'சனி, ஞாயிறு அன்று' };
const by = (f: { today: boolean; through: number }) => (f.today ? 'இந்த மாதம் இதுவரை' : `இந்த மாதம் ${f.through}-ம் தேதி வரை`);

export const foundLines: (typeof Lines)['en-IN'] = {
  on: (x) => x,
  shift: (f) => (f.perPayment
    ? { title: `${f.a} அதிக முறை, ${f.b} சராசரி குறைவு`, note: `${by(f)} ${f.count} முறை, போன மாதம் இதே நாள் வரை ${f.lastCount} முறை. ${f.than === 'grocery' ? 'கடை பில்லின் சராசரி' : `${f.b} சராசரி`} ${f.was}-லிருந்து ${f.other} ஆகக் குறைந்தது.` }
    : { title: `${f.a} அதிகம், ${f.b} குறைவு`, note: `${f.through}-ம் தேதி வரை: ${f.a} போன மாதம் ${f.last}, இந்த மாதம் ${f.total}. ${f.b} ${f.was}-லிருந்து ${f.other} ஆகக் குறைந்தது.` }),
  creep: (f) => ({ title: `${f.a} · ஒரு முறைக்கு ${f.more} அதிகம்`, note: `${by(f)} ${f.count} பேமெண்ட்டின் சராசரி ${f.average}. போன மாதம் இதே தேதி வரை ${f.before}.` }),
  more_for_less: (f) => ({ title: `${f.a}: அதிக முறை, ஆனால் செலவு குறைவு`, note: `${by(f)} ${f.count} பேமெண்ட், மொத்தம் ${f.total}. போன மாதம் இதே தேதி வரை ${f.lastCount} பேமெண்ட், ${f.last}.` }),
  win: (f) => ({ title: `${f.a} செலவு குறைந்துகொண்டே வருகிறது`, note: `ஒவ்வொரு மாதமும் முதல் ${f.through} நாளில்: ${f.old} ${f.earlier}, ${f.prev} ${f.last}, ${f.m} ${f.total}.` }),
  cluster: (f) => ({ title: `${f.a}: ${f.time} அதிகம் செலவாகிறது`, note: `${by(f)} ${f.all ? `ஆன ${f.total} முழுவதும்` : `ஆன ${f.total}-ல் ${f.part}`} ${f.when === 'all' ? '' : hours[f.when]} போனது.` }),
};
