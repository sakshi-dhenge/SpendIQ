import { chargesOf, moneyOf } from '../../brain/insights/look.ts';
import { cantWait, insightsOf, type Insight } from '../../brain/insights/index.ts';
import { answer } from '../../core/ask.ts';
import { bookOf, groupOf, isSpent, monthOf } from '../../core/book.ts';
import { longDate } from '../../core/format.ts';
import { categoryState, coverFor, dayKey } from '../../core/money.ts';
import { mayStop, running } from '../../core/repeats.ts';
import type { Look } from '../../core/screen.ts';
import type { Lang } from '../../core/types.ts';
import { accountCopy } from '../../i18n/accounts.ts';
import { agentCopy } from '../../i18n/agent.ts';
import { foundOpening } from '../../i18n/found.ts';
import { insightWords } from '../../i18n/insights.ts';
import { nudgeCopy } from '../../i18n/nudges.ts';
import { categoryWords } from '../../i18n/words.ts';
import type { World } from './context.ts';

export type Noticed = {
  id: string; title: string; note: string; proof: string[];
  picture?: Look; next?: string[]; first?: Look;
};

const money = (of: 'bank' | 'card' | 'free'): Look => ({ as: 'route', route: { kind: 'money', of } });
const compare = (budget: string): Look => ({ as: 'versus', of: { period: 'this_month', budget }, than: 'last_month' });

const LESS: Insight['kind'][] = ['found', 'month', 'orders', 'cabs', 'baskets'];
function observation(x: Insight, lang: Lang): Noticed {
  const say = agentCopy[lang].opening;
  // What they spend on by choice can be changed, so that is the next thing to ask.
  const next = LESS.includes(x.kind) && x.facts.shape !== 'win' && x.facts.shape !== 'more_for_less' ? { next: [say.less] } : {};
  if (x.kind === 'found') return { ...foundOpening(x, lang), ...next };
  const { title, note } = insightWords(x, lang);
  const { id, kind, proof } = x;
  const opening = { id, title, note, proof };
  if (kind === 'month' && x.about) return { ...opening, ...next, picture: compare(x.about) };
  if (kind === 'ahead') return { ...opening, picture: { as: 'route', route: { kind: 'goal' } } };
  if (kind === 'short' || kind === 'free') return { ...opening, picture: money(kind === 'short' ? 'bank' : 'free') };
  if (kind === 'part_paid') return { ...opening, picture: money('card'), next: [say.enough], first: money('free') };
  const label = kind === 'twice' || kind === 'price_up' ? say.charges : say.payments;
  return { ...opening, ...next, picture: { as: 'picked', title: label, ids: proof } };
}

export function noticedIn(l: World, now: Date, lang: Lang): Noticed | undefined {
  const all = insightsOf(l, now).filter(x => !l.said?.[`talk:${x.id}`]);
  const x = all.find(cantWait) ?? all[0];
  return x && observation(x, lang);
}

/** Only the subject survives a delay between delivery and the tap. Recheck amounts, dates and the budget offering cover. */
export function openerIn(l: World, now: Date, about: string, title: string, body: string, lang = l.profile.lang): Noticed {
  const [, kind, rest = ''] = /^([a-z]+)-(.*)$/s.exec(about) ?? [];
  const say = agentCopy[lang].opening;
  const changed: Noticed = { id: about, title: say.changed, note: '', proof: [] };
  if (kind === 'costs') {
    const x = insightsOf(l, now).find(i => rest.startsWith(`${i.id}-`));
    if (x) return observation(x, lang);
    return changed;
  }
  if (kind === 'budget' || kind === 'tell') {
    const id = rest.replace(/^\d{4}-\d\d-\d+-/, '');
    const c = l.categories.find(x => x.id === id);
    if (!c) return changed;
    const proof = (bookOf(l.spends).months.get(monthOf(now)) ?? []).filter(e => isSpent(e) && e.ts <= +now && groupOf(e, l.categories) === id).map(e => e.s.id);
    const to = categoryWords(lang, c);
    const base = { id: about, proof, picture: { as: 'picked' as const, title: say.month(to), ids: proof } };
    const { left } = categoryState(c, l.spends, now);
    const cover = coverFor(id, l.categories, l.spends, now);
    if (cover) {
      const from = categoryWords(lang, cover.from);
      return { ...base, title: say.over(to, cover.amount), note: say.room(from), next: [say.move(cover.amount, from, to), say.why(to)],
        first: { as: 'route', route: { kind: 'move', amount: cover.amount, from: cover.from.id, to: id } } };
    }
    if (left < 0) return { ...base, title: say.over(to, -left), note: '', next: [say.why(to)], first: compare(id) };
    const a = answer({ kind: 'category_left', categoryId: id }, l, now, lang);
    return { ...base, title: [a.headline, a.after].filter(Boolean).join(' '), note: a.text };
  }
  if (kind === 'bill') {
    const bill = moneyOf(l, now).accounts.cards.find(c => c.bill && rest === `${c.account}-${c.bill.due}`)?.bill;
    const copy = accountCopy[lang].nudge;
    const base = { ...changed, picture: money('card') };
    return bill ? { ...base, title: copy.title(bill.left, longDate(new Date(bill.due + 'T00:00:00'), lang)), note: copy.body, next: [say.enough], first: money('free') } : base;
  }
  if (kind === 'debit') {
    const due = running(l.spends, now, l.choices).find(u => rest === `${u.merchant}-${dayKey(u.on)}`);
    if (!due) return changed;
    const proof = chargesOf(due, l.spends).slice(-6).map(s => s.id);
    const first = { as: 'route' as const, route: { kind: 'next_debit' as const, name: due.merchant } };
    const a = answer(first.route, l, now, lang);
    const stop = mayStop(due, l.profile.rent);
    const line = due.inDays === 1 && stop ? nudgeCopy(lang).debit(due.merchant, due.amount) : { title: a.headline + ' ' + a.after, body: a.text };
    return { id: about, title: line.title, note: line.body, proof, picture: { as: 'picked', title: say.charges, ids: proof },
      ...(stop && { next: [say.stop(due.merchant), say.keep], first }) };
  }
  return { id: about, title, note: body, proof: [] };
}
