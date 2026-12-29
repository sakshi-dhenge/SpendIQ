import { type askCopy as Asks, type foundCopy as Copy, type foundKinds as Kinds, type foundLines as Lines, type foundTimes as Times } from '../found.ts';
import { alli, ge, inda } from './ends.ts';

export const foundCopy: (typeof Copy)['en-IN'] = { noticed: 'ಚಾಣಕ್ಯ ಗಮನಿಸಿದ್ದು', options: 'ಆಪ್ಷನ್‌ಗಳು', dismiss: 'ಉಪಯೋಗ ಇಲ್ಲ', quiet: 'ಇನ್ನು ಇದರ ಬಗ್ಗೆ ಹೇಳಲ್ಲ', payments: 'ಈ ಪೇಮೆಂಟ್‌ಗಳು' };

export const askCopy: (typeof Asks)['en-IN'] = {
  where: (c) => `ಈ ತಿಂಗಳು ${c.on} ದುಡ್ಡು ಎಲ್ಲಿ ಖರ್ಚಾಯ್ತು?`, less: (c) => `${c.on} ಖರ್ಚು ಹೇಗೆ ಕಡಿಮೆ ಮಾಡೋದು?`, versus: (c) => `ಕಳೆದ ತಿಂಗಳಿಗೆ ಹೋಲಿಸಿದರೆ ${c.on} ಎಷ್ಟು ಖರ್ಚಾಗಿದೆ?`,
  shop: (name) => `ಈ ತಿಂಗಳು ${name} ಮೇಲೆ ಎಷ್ಟು ಖರ್ಚಾಯ್ತು?`, bill: 'ನನ್ನ ಕಾರ್ಡ್ ಬಿಲ್ ಯಾವಾಗ ಕಟ್ಟಬೇಕು?', plans: 'ಯಾವ ಯಾವ ಸಬ್‌ಸ್ಕ್ರಿಪ್ಶನ್‌ಗೆ ಕಟ್ತಿದ್ದೀನಿ?',
};

/** Ready to stand before "ಖರ್ಚು": "ಕ್ಯಾಬ್ ಮೇಲೆ". */
export const foundKinds: (typeof Kinds)['en-IN'] = { food_app: 'ಫುಡ್ ಡೆಲಿವರಿ ಮೇಲೆ', eating_out: 'ಹೊರಗೆ ಊಟದ ಮೇಲೆ', quick: 'ದಿನಸಿ ಡೆಲಿವರಿ ಮೇಲೆ', grocery: 'ದಿನಸಿ ಅಂಗಡಿಗಳಲ್ಲಿ', cab: 'ಕ್ಯಾಬ್ ಮೇಲೆ', travel: 'ಟ್ರಾವೆಲ್ ಮೇಲೆ', fuel: 'ಪೆಟ್ರೋಲ್ ಮೇಲೆ', online: 'ಆನ್‌ಲೈನ್ ಶಾಪಿಂಗ್ ಮೇಲೆ', store: 'ಅಂಗಡಿಗಳಲ್ಲಿ', fun: 'ಸಿನಿಮಾ, ಮೋಜಿನ ಮೇಲೆ' };
export const foundTimes: (typeof Times)['en-IN'] = { morning: 'ಬೆಳಿಗ್ಗೆ', afternoon: 'ಮಧ್ಯಾಹ್ನ', evening: 'ಸಂಜೆ', night: 'ರಾತ್ರಿ', weekends: 'ಶನಿವಾರ, ಭಾನುವಾರ', weekdays: 'ಸೋಮವಾರದಿಂದ ಶುಕ್ರವಾರ' };

type Said = Parameters<(typeof Lines)['en-IN']['win']>[0];
const by = (f: Said) => (f.today ? 'ಈ ತಿಂಗಳು ಇಲ್ಲಿಯವರೆಗೆ' : `${alli(f.m)} ${f.through}ನೇ ತಾರೀಖಿನವರೆಗೆ`);

export const foundLines: (typeof Lines)['en-IN'] = {
  on: (x) => `${x} ಮೇಲೆ`,
  shift: (f) => (f.toDoor && f.perPayment
    ? { title: 'ದಿನಸಿ ಈಗ ಹೆಚ್ಚು ಸಲ ಮನೆಗೇ ಬರ್ತಿದೆ', note: `${by(f)} ${f.count} ಸಲ, ಕಳೆದ ತಿಂಗಳು ಅಷ್ಟರಲ್ಲಿ ${f.lastCount} ಸಲ. ಅಂಗಡಿಯ ಸರಾಸರಿ ಬಿಲ್ ${inda(f.was)} ${ge(f.other)} ಇಳಿದಿದೆ.` }
    : f.perPayment
      ? { title: `${f.a} ಹೆಚ್ಚು ಸಲ, ${f.b} ಸಣ್ಣ ಮೊತ್ತ`, note: `${by(f)} ${f.count} ಪೇಮೆಂಟ್, ಕಳೆದ ತಿಂಗಳು ಇದೇ ತಾರೀಖಿಗೆ ${f.lastCount}. ${f.b} ಸರಾಸರಿ ಪೇಮೆಂಟ್ ${inda(f.was)} ${ge(f.other)} ಇಳಿದಿದೆ.` }
      : { title: `${f.a} ಜಾಸ್ತಿ, ${f.b} ಕಡಿಮೆ`, note: `${f.through}ನೇ ತಾರೀಖಿನವರೆಗೆ ನೋಡಿದರೆ, ಕಳೆದ ತಿಂಗಳಿಗಿಂತ ${f.a} ಖರ್ಚು ${inda(f.last)} ${ge(f.total)} ಏರಿದೆ. ${f.b} ${inda(f.was)} ${ge(f.other)} ಇಳಿದಿದೆ.` }),
  creep: (f) => ({ title: `${f.a} ಪ್ರತಿ ಪೇಮೆಂಟ್‌ಗೆ ${f.more} ಜಾಸ್ತಿ`, note: `${by(f)} ${f.count} ಪೇಮೆಂಟ್‌ಗಳ ಸರಾಸರಿ ${f.average}. ಕಳೆದ ತಿಂಗಳು ಇದೇ ತಾರೀಖಿಗೆ ${f.before}.` }),
  more_for_less: (f) => ({ title: `${f.a} ಹೆಚ್ಚು ಸಲ, ಆದರೆ ಕಡಿಮೆ ಖರ್ಚು`, note: `${by(f)} ${f.count} ಪೇಮೆಂಟ್‌ಗೆ ${f.total}. ಕಳೆದ ತಿಂಗಳು ಇದೇ ತಾರೀಖಿಗೆ ${f.lastCount} ಪೇಮೆಂಟ್‌ಗೆ ${f.last}.` }),
  win: (f) => ({ title: `${f.a} ಖರ್ಚು ಕಡಿಮೆ ಆಗ್ತಾ ಬಂದಿದೆ`, note: `ಪ್ರತಿ ತಿಂಗಳ ಮೊದಲ ${f.through} ದಿನದಲ್ಲಿ: ${alli(f.old)} ${f.earlier}, ${alli(f.prev)} ${f.last}, ${alli(f.m)} ${f.total}.` }),
  cluster: (f) => ({ title: `${f.a} ಜಾಸ್ತಿ ಖರ್ಚು ${f.time}`, note: `${by(f)} ${f.all ? `ಆದ ಎಲ್ಲ ${f.total}` : `ಆದ ${alli(f.total)} ${f.part}`} ${{ morning: 'ಬೆಳಿಗ್ಗೆ 5ರಿಂದ ಮಧ್ಯಾಹ್ನ 12ರ ನಡುವೆ', afternoon: 'ಮಧ್ಯಾಹ್ನ 12ರಿಂದ ಸಂಜೆ 5ರ ನಡುವೆ', evening: 'ಸಂಜೆ 5ರಿಂದ ರಾತ್ರಿ 9ರ ನಡುವೆ', night: 'ರಾತ್ರಿ 9ರಿಂದ ಬೆಳಿಗ್ಗೆ 5ರ ನಡುವೆ', weekdays: 'ಸೋಮವಾರದಿಂದ ಶುಕ್ರವಾರದ ನಡುವೆ', weekends: 'ಶನಿವಾರ, ಭಾನುವಾರ' }[f.when as 'night']} ಹೋಗಿದೆ.` }),
};
