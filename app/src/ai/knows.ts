import type { Fact } from '../core/about.ts';
import type { Ledger } from '../core/ask.ts';
import { rupees } from '../core/format.ts';
import { wordsOf } from '../core/when.ts';
import { guessCategory } from '../services/parse.ts';
import { maskWords, type Names } from './names.ts';
import { MOST } from './wire.ts';

const BILLS = {
  rent: ['pays rent', /\brent\b|kira[ay]|bhad[ae]|किराय|भाड/], emi: ['pays a loan', /\b(emi|loan)\b|लोन|कर्ज|ईएमआय|ईएमआई/], family: ['sends money home', /\b(home|family|ghar|mummy|papa|parents)\b|घर|आई|माँ|पापा/],
  sip: ['invests', /\b(sip|invest\w*)\b|निवेश|गुंतव/], insurance: ['pays for insurance', /insurance|\bbima\b|बीमा|विमा/],
} as const;
const DAY = 86_400_000;
/** Payday matters to an answer only around the day itself. */
const [SOON, SINCE] = [5, 2];

/** "Gets paid in 2 days", while it is near. */
export function paydayNear(payday: number | 'last', now: Date): string | undefined {
  const [y, m, d] = [now.getFullYear(), now.getMonth(), now.getDate()];
  const inMonth = (k: number) => {
    const end = new Date(y, m + k + 1, 0);
    if (payday !== 'last') return new Date(y, m + k, Math.min(payday, end.getDate()));
    while (end.getDay() % 6 === 0) end.setDate(end.getDate() - 1);
    return end;
  };
  const days = [-1, 0, 1].map((k) => Math.round((+inMonth(k) - +new Date(y, m, d)) / DAY));
  const near = days.find((n) => n >= -SINCE && n <= SOON);
  if (near === undefined) return undefined;
  return near > 1 ? `gets paid in ${near} days` : near === 1 ? 'gets paid tomorrow' : near === 0 ? 'gets paid today' : near === -1 ? 'was paid yesterday' : `was paid ${-near} days ago`;
}

const HOURS = /\bhabits?\b|\blate\b|\bnights?\b|\bevenings?\b|\bpattern\b|\bwhen do i\b|\braat\b|\baada?t\b|\bratri\b|\bsavay\b|रात|आदत|शाम|सवय|संध्याकाळ/i;

/**
 * What is true about them and changes advice, as short lines: first whatever they just spoke of, then what has to be paid, what
 * they keep and what they could do without, what they share, payday and one habit. Pay and the reason for the goal stay here.
 */
export function knowsFor(facts: Fact[], l: Pick<Ledger, 'categories' | 'spends'>, heard: string, now: Date, names: Names): string[] {
  const said = new Set(wordsOf(heard));
  const spoken = heard.toLowerCase();
  const about = guessCategory(heard, l.categories);
  const budget = (id?: string) => l.categories.find((c) => c.id === id)?.name.toLowerCase();
  const lines: { line: string; rank: number; now: boolean }[] = [];
  const add = (rank: number, line: string, isNow: boolean) => lines.push({ line, rank, now: isNow });
  for (const f of facts) {
    if (f.key === 'bill') {
      const [what, words] = BILLS[f.subject as keyof typeof BILLS] ?? [];
      if (what) add(0, `${what}, ${rupees(f.value.amount)}${f.value.day ? ` on day ${f.value.day}` : ''}`, words.test(spoken));
    } else if (f.key === 'worth') {
      const thing = maskWords(f.subject, l.spends, names);
      const keeps = f.value === 'yes';
      add(keeps ? 1 : 2, f.from === 'noticed' ? `${keeps ? 'finds' : 'doesn’t find'} ${thing} worth it` : `${keeps ? 'wants to keep' : 'could do without'} ${thing}`, wordsOf(f.subject).some((w) => w.length > 2 && said.has(w)));
    } else if (f.key === 'splits' && f.value > 1 && budget(f.subject)) add(3, `shares ${budget(f.subject)} with ${f.value - 1}`, about === f.subject);
    else if (f.key === 'payday') { const near = paydayNear(f.value, now); if (near) add(4, near, false); }
  }
  // A habit is only worth telling when more than half of what we saw agrees with it.
  // When they order is said only to somebody who asks about it: as advice, an hour of the day is no help.
  const habit = facts.flatMap((f) => (f.key === 'habit' && f.sure > 0.5 && (f.subject !== 'late_orders' || HOURS.test(heard)) ? [f] : [])).sort((a, b) => b.sure - a.sure)[0];
  const seems = habit && {
    late_orders: 'most of their food money goes after 8 pm', weekend_shopper: 'most of their shopping is at weekends', after_payday: 'most of their money goes in the week after payday',
    small_spends: 'makes many small payments', good_at_skipping: `skips ${budget(habit.value.categoryId) ?? 'things'} most often`,
  }[habit.subject];
  if (seems) add(5, seems, !!about && about === habit.value.categoryId);
  return lines.sort((a, b) => Number(b.now) - Number(a.now) || a.rank - b.rank).slice(0, MOST.knows).map((x) => x.line);
}
