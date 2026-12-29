import type { featureCopy as Copy } from '../../recap/features.ts';

export const featureCopy: (typeof Copy)['en-IN'] = {
  label: 'ਅੰਕੜਿਆਂ ਵਿੱਚ',
  clock: { a: 'ਦੁਪਹਿਰ ਤੋਂ ਪਹਿਲਾਂ', b: 'ਰਾਤ 9 ਤੋਂ ਬਾਅਦ', more: { a: (by) => `ਰਾਤ 9 ਤੋਂ ਬਾਅਦ ਦੇ ਖ਼ਰਚ ਨਾਲੋਂ ${by} ਵੱਧ।`, b: (by) => `ਦੁਪਹਿਰ ਤੋਂ ਪਹਿਲਾਂ ਦੇ ਖ਼ਰਚ ਨਾਲੋਂ ${by} ਵੱਧ।` } },
  baskets: { a: 'ਝਟਪਟ ਡਿਲੀਵਰੀ', b: 'ਕਰਿਆਨੇ ਦੀਆਂ ਦੁਕਾਨਾਂ', more: { a: (by) => `ਕਰਿਆਨੇ ਦੀਆਂ ਦੁਕਾਨਾਂ ਨਾਲੋਂ ${by} ਵੱਧ।`, b: (by) => `ਝਟਪਟ ਡਿਲੀਵਰੀ ਐਪਾਂ ਨਾਲੋਂ ${by} ਵੱਧ।` } },
  orders: { a: 'ਫ਼ੂਡ ਐਪ', b: 'ਰੈਸਟੋਰੈਂਟ', more: { a: (by) => `ਰੈਸਟੋਰੈਂਟਾਂ ਨਾਲੋਂ ${by} ਵੱਧ।`, b: (by) => `ਫ਼ੂਡ ਐਪਾਂ ਨਾਲੋਂ ${by} ਵੱਧ।` } },
  weekend: { a: 'ਸ਼ਨੀ-ਐਤਵਾਰ', b: 'ਬਾਕੀ ਦਿਨ', more: { a: (by) => `ਬਾਕੀ ਸਾਰੇ ਦਿਨਾਂ ਦੇ ਕੁੱਲ ਖ਼ਰਚ ਨਾਲੋਂ ${by} ਵੱਧ।`, b: (by) => `ਸਾਰੇ ਸ਼ਨੀ-ਐਤਵਾਰ ਦੇ ਕੁੱਲ ਖ਼ਰਚ ਨਾਲੋਂ ${by} ਵੱਧ।` } },
  busy: { title: 'ਸਭ ਤੋਂ ਰੁੱਝਿਆ ਦਿਨ', line: (count, places) => `ਇੱਕੋ ਦਿਨ ਵਿੱਚ ${places} ਥਾਵਾਂ ਤੇ ${count} ਪੇਮੈਂਟ।` },
  gap: { title: 'ਸਭ ਤੋਂ ਲੰਮੀ ਬ੍ਰੇਕ', days: (n) => `${n} ਦਿਨ`, line: (from, to) => `${from} ਤੋਂ ${to} ਤੱਕ ਫ਼ੂਡ ਐਪ ਤੇ ਕੋਈ ਪੇਮੈਂਟ ਨਹੀਂ ਹੋਇਆ।` },
  journeys: { title: 'ਕੈਬ ਦਾ ਕੁੱਲ ਖ਼ਰਚ', line: (count, each) => `${count} ਪੇਮੈਂਟ, ਹਰ ਵਾਰ ਲਗਭਗ ${each}।` },
  repeat: { title: 'ਉਹੀ ਥਾਂ, ਉਹੀ ਰਕਮ', line: (amount, times) => `ਇੱਕੋ ਥਾਂ ਤੇ ${amount}, ${times} ਵਾਰ।`, named: (place, amount, times) => `${place} ਤੇ ${amount}, ${times} ਵਾਰ।` },
  three: { title: 'ਸਭ ਤੋਂ ਵੱਡੇ ਤਿੰਨ ਪੇਮੈਂਟ', line: 'ਦੁਕਾਨਾਂ ਤੇ ਹੋਏ ਖ਼ਰਚ ਦਾ ਇੰਨਾ ਹਿੱਸਾ ਸਿਰਫ਼ ਇਨ੍ਹਾਂ ਪੇਮੈਂਟ ਦਾ ਸੀ।' },
  halfway: { title: 'ਇਸ ਦਿਨ ਤੱਕ ਅੱਧਾ ਖ਼ਰਚ', line: (days, rest) => `ਦੁਕਾਨਾਂ ਦਾ ਅੱਧਾ ਖ਼ਰਚ ${days} ਦਿਨਾਂ ਵਿੱਚ ਹੋਇਆ, ਬਾਕੀ ਅੱਧਾ ${rest} ਦਿਨਾਂ ਵਿੱਚ।` },
};
