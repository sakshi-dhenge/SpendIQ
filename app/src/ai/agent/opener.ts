import { chargesOf } from '../../brain/insights/look.ts';
import { cantWait, insightsOf, type Insight } from '../../brain/insights/index.ts';
import { bookOf, groupOf, isSpent, monthOf } from '../../core/book.ts';
import { dayKey } from '../../core/money.ts';
import { running } from '../../core/repeats.ts';
import type { Lang } from '../../core/types.ts';
import { insightWords } from '../../i18n/insights.ts';
import type { World } from './context.ts';

/** What she may begin a conversation with. The phone decides it and has the facts, so it can be said with no network. */
export type Noticed = { id: string; title: string; note: string; /** For the model, in English when the phone wrote it now. */ text: string; /** A balance or a bill is in it, so the phone says it alone. */ here?: true; /** The payments behind it. */ proof: string[] };

/** What a bank balance or a card bill is in. */
const PRIVATE = ['short', 'part_paid', 'free'];
const held = (x: Insight) => (PRIVATE.includes(x.kind) ? { here: true as const } : {});

/** The one thing worth beginning with now. Undefined when nothing is new. */
export function noticedIn(l: World, now: Date, lang: Lang): Noticed | undefined {
  const all = insightsOf(l, now).filter((x) => !l.said?.[`talk:${x.id}`]);
  const x = all.find(cantWait) ?? all[0];
  if (!x) return undefined;
  const [mine, en] = [insightWords(x, lang), insightWords(x, 'en-IN')];
  return { id: x.id, title: mine.title, note: mine.note, text: `${en.title}. ${en.note}`, ...held(x), proof: x.proof };
}

/** The notification they tapped, as her opening: its own words, and the payments behind them. `about` is the nudge's. */
export function openerIn(l: World, now: Date, about: string, title: string, body: string): Noticed {
  const said = { title, note: body, text: `${title}${/[.?!।]$/.test(title) ? '' : '.'} ${body}` };
  const [, kind, rest = ''] = /^([a-z]+)-(.*)$/s.exec(about) ?? [];
  const spentOn = (id: string) => (bookOf(l.spends).months.get(monthOf(now)) ?? []).filter((e) => isSpent(e) && e.ts <= +now && groupOf(e, l.categories) === id).map((e) => e.s.id);
  if (kind === 'costs') {
    const x = insightsOf(l, now).find((i) => rest.startsWith(`${i.id}-`));
    // One that is over by now may still have been about a balance.
    return { id: x?.id ?? about, ...said, ...(x ? held(x) : PRIVATE.some((p) => rest.startsWith(p)) && { here: true as const }), proof: x?.proof ?? [] };
  }
  if (kind === 'bill') return { id: about, ...said, here: true, proof: [] };
  if (kind === 'budget') return { id: about, ...said, proof: spentOn(rest) };
  if (kind === 'tell') return { id: about, ...said, proof: spentOn(rest.replace(/^\d{4}-\d\d-\d+-/, '')) };
  if (kind === 'debit') {
    const due = running(l.spends, now, l.choices).find((u) => rest === `${u.merchant}-${dayKey(u.on)}`) ?? running(l.spends, now, l.choices).find((u) => rest.startsWith(`${u.merchant}-`));
    return { id: about, ...said, proof: due ? chargesOf(due, l.spends).slice(-6).map((s) => s.id) : [] };
  }
  return { id: about, ...said, proof: [] };
}
