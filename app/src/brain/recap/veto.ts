import { inMonth } from '../../core/money.ts';
import { choiceKey, standing, upcoming } from '../../core/repeats.ts';
import type { Skip } from '../../core/types.ts';
import { planName } from '../insights/look.ts';
import type { Ledger } from '../now.ts';
import type { When } from './look.ts';
import { namedAs } from './things.ts';
import type { Refused, VetoPage } from './types.ts';

const refused = (s: Skip): Refused => ({ id: s.id, amount: s.amount, on: new Date(s.at), budget: s.categoryId, ...namedAs(s.item) });

/** The plans they said they cancelled in this month, each at one charge. One that was charged again since then is still running. */
function cancelledIn(l: Ledger, { now, at }: When): VetoPage['cancelled'] {
  const { choices = {} } = l;
  return upcoming(l.spends, now)
    .filter((u) => { const day = choices[choiceKey(u, choices)]?.cancelled; return !!day && standing(u, choices) === 'cancelled' && inMonth(`${day}T00:00:00`, at); })
    .map((u) => ({ name: planName(u), amount: u.amount }));
}

export function veto(l: Ledger, when: When): VetoPage | undefined {
  const skips = l.skips.filter((s) => s.amount > 0 && inMonth(s.at, when.at) && new Date(s.at) <= when.at).sort((a, b) => a.at.localeCompare(b.at)).map(refused);
  const cancelled = cancelledIn(l, when);
  const all = [...skips, ...cancelled];
  return all.length ? { is: 'veto', amount: all.reduce((n, x) => n + x.amount, 0), count: all.length, skips, cancelled } : undefined;
}
