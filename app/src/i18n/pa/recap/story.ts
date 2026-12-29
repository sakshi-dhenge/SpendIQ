import type { BadgePage, DangerPage } from '../../../brain/recap/index.ts';
import { rupees, weekdayName } from '../../../core/format.ts';
import { itemWords } from '../../items.ts';
import type { recapStoryCopy as Copy } from '../../recap/story.ts';
import { biggest } from '../../recap/story.ts';
import { skipAmount } from '../../skips.ts';

const PA = 'pa-IN';
const SHORT = 16;
const FITS = 18;
const isShort = (x: string) => x.length <= SHORT;
const lines = (...x: (string | false | undefined)[]) => x.filter(Boolean).join('\n');
const part = (n: number) => `${Math.round(Math.min(1, n) * 100)}%`;
const HOURS_PA: Record<number, string> = { 12: 'ਦੁਪਹਿਰ 12', 17: 'ਸ਼ਾਮ 5', 20: 'ਰਾਤ 8' };
const hoursPa = ({ from, to }: DangerPage) => (!from && to === 24 ? '' : !from ? `, ${HOURS_PA[to]} ਤੋਂ ਪਹਿਲਾਂ` : to === 24 ? `, ${HOURS_PA[from]} ਤੋਂ ਬਾਅਦ` : `, ${HOURS_PA[from]} ਤੋਂ ${HOURS_PA[to]}`);

const badgePa = ({ who, count: n, of }: BadgePage, { month, soFar }: { month: string; before: string; soFar: boolean }) => {
  switch (who) {
    case 'slayer': return { title: 'ਸਬਸਕ੍ਰਿਪਸ਼ਨ ਨੂੰ ਅਲਵਿਦਾ', line: `${month} ਵਿੱਚ ${n} ਪਲਾਨ ਬੰਦ ${n === 1 ? 'ਕੀਤਾ' : 'ਕੀਤੇ'}।` };
    case 'midnight': return { title: 'ਮਿਡਨਾਈਟ ਫ਼ੂਡੀ', line: `ਖਾਣੇ ਦੇ ${of} ਵਿੱਚੋਂ ${n} ਆਰਡਰ\nਰਾਤ 11 ਵਜੇ ਤੋਂ ਬਾਅਦ ਆਏ।` };
    case 'after8': return { title: 'ਆਫ਼ਟਰ-8 ਫ਼ੂਡੀ', line: `ਖਾਣੇ ਦੇ ${of} ਵਿੱਚੋਂ ${n} ਆਰਡਰ\nਰਾਤ 8 ਵਜੇ ਤੋਂ ਬਾਅਦ ਆਏ।` };
    case 'minimalist': return { title: 'ਥੋੜ੍ਹੇ ਵਿੱਚ ਖ਼ੁਸ਼', line: `${n === 1 ? 'ਬਜਟ' : `ਸਾਰੇ ${n} ਬਜਟ`} ਲਿਮਿਟ ਵਿੱਚ, ਅਤੇ ${soFar ? 'ਪਿਛਲੇ ਮਹੀਨੇ ਇਸੇ ਤਰੀਕ ਤੱਕ ਨਾਲੋਂ' : 'ਉਸ ਤੋਂ ਪਿਛਲੇ ਮਹੀਨੇ ਨਾਲੋਂ'} ਘੱਟ ਖ਼ਰਚ।` };
    case 'sayer': return { title: 'ਨਾਂਹ ਕਹਿਣ ਵਿੱਚ ਮਾਹਿਰ', line: `${month} ਵਿੱਚ ${n} ਵਾਰ ਨਾਂਹ ਕਹੀ।` };
    case 'tracker': return { title: 'ਪੱਕਾ ਹਿਸਾਬ', line: `${month} ਦੇ ${n} ਪੇਮੈਂਟ, ਸਭ ਇੱਕੋ ਜਗ੍ਹਾ।` };
  }
};

export const recapStoryCopy: (typeof Copy)['en-IN'] = {
  headline(p, { month, before, soFar }) {
    const than = soFar ? `${p.till} ${before} ਤੱਕ` : before;
    return {
      name: soFar ? `${month}, ਹੁਣ ਤੱਕ` : `ਤੁਹਾਡਾ ${month}`,
      title: rupees(p.total),
      line: lines(
        `${p.count} ਪੇਮੈਂਟ।`,
        p.before && (p.before.way === 'same' ? `ਲਗਭਗ ${than} ਜਿੰਨਾ ਹੀ।` : `${than} ਨਾਲੋਂ ${p.before.percent}% ${p.before.way === 'less' ? 'ਘੱਟ' : 'ਵੱਧ'}।`),
      ),
    };
  },
  danger: (p) => ({
    name: 'ਸਭ ਤੋਂ ਵੱਧ ਖ਼ਰਚ ਕਦੋਂ ਹੋਇਆ',
    title: `${weekdayName(p.weekday, PA)}${hoursPa(p)}`,
    line: `ਇਸ ਸਮੇਂ ${rupees(p.spent)} ਗਏ, ਖਾਣੇ ਅਤੇ ਸ਼ਾਪਿੰਗ ਦੇ ਖ਼ਰਚ ਦਾ ${p.percent}%।`,
  }),
  loyal(p) {
    const times = p.food ? `${p.visits} ਆਰਡਰ` : `${p.visits} ਵਾਰ`;
    const line = `ਕੁੱਲ ${rupees(p.spent)},\nਹਰ ਵਾਰ ਲਗਭਗ ${rupees(p.each)}।`;
    return {
      name: 'ਵਾਰ-ਵਾਰ ਇੱਥੇ',
      ...(isShort(p.shop) ? { title: `${p.shop}, ${times}`, line } : { title: `ਇੱਕੋ ਦੁਕਾਨ, ${times}`, line: `${p.shop}: ${line}` }),
    };
  },
  leak: (p) => ({
    name: 'ਛੋਟੇ ਪੇਮੈਂਟ, ਮਿਲਾ ਕੇ',
    title: `ਛੋਟੇ ਪੇਮੈਂਟਾਂ ਵਿੱਚ ${rupees(p.spent)}`,
    line: `${rupees(p.under)} ਤੋਂ ਘੱਟ ਦੇ ${p.count} ਪੇਮੈਂਟ।\nਸਫ਼ਰ ਦਾ ਖ਼ਰਚ ਇਸ ਵਿੱਚ ਨਹੀਂ ਹੈ।`,
  }),
  veto(p) {
    const most = biggest(p);
    const show = most && most.item.length <= FITS ? most : undefined;
    const plans = p.cancelled.length;
    return {
      name: 'ਜੋ ਤੁਸੀਂ ਛੱਡਿਆ',
      title: `ਨਾਂਹ ਕਹਿ ਕੇ ${skipAmount(PA, p)} ਖ਼ਰਚ ਨਹੀਂ ਕੀਤੇ`,
      line: lines(
        `${p.count} ਵਾਰ ਨਾਂਹ ਕਹੀ।`,
        plans ? `${plans} ਪਲਾਨ ਬੰਦ ${plans === 1 ? 'ਕੀਤਾ' : 'ਕੀਤੇ'}।` : show && `ਸਭ ਤੋਂ ਮਹਿੰਗੀ ਖ਼ਰੀਦ: ${itemWords(PA, show.item)}, ${skipAmount(PA, show)}।`,
      ),
    };
  },
  goal(p) {
    const [was, now] = [part(p.was), part(p.now)];
    const moved = was === now ? now : `${was} ਤੋਂ ${now}`;
    const from = lines(
      p.fromPlan > 0 && `${rupees(p.fromPlan)} ਤੁਹਾਡੇ ਪਲਾਨ ਤੋਂ${p.fromSkips > 0 ? ',' : '।'}`,
      p.fromSkips > 0 && `${rupees(p.fromSkips)} ਨਾਂਹ ਕਹਿਣ ਨਾਲ।`,
    );
    return {
      name: 'ਤੁਹਾਡਾ ਟੀਚਾ',
      counted: `${rupees(p.target)} ਵਿੱਚੋਂ ${rupees(p.saved)}`,
      ...(isShort(p.goal) ? { title: `${p.goal}: ${moved}`, line: from } : { title: `${moved} ਤੱਕ`, line: `${p.goal}।\n${from}` }),
    };
  },
  badge: (p, m) => ({ name: `${m.month} ਦਾ ਬੈਜ`, ...badgePa(p, m) }),
};
