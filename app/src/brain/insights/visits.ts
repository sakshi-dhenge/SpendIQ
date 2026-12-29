import { everyApp, names } from '../../core/apps.ts';
import { DAY, ids, nameOf, recentAll } from './look.ts';
import type { Rule } from './types.ts';

const DAYS = 7;
const OFTEN = 4;

/**
 * They opened a shop's app far more often than they paid there. Leaving without buying is the hardest part and nobody ever
 * notices it, so this says so, as a count and never as praise. The phone counts the visits, and only to apps they left on.
 */
export const visits: Rule = {
  kind: 'visits',
  look(l, now) {
    const from = +now - DAYS * DAY;
    const recent = (l.visits ?? []).filter((v) => v.at >= from && v.at <= +now);
    if (recent.length < OFTEN) return [];
    const rows = recentAll(l.spends, now, DAYS).flatMap(({ s }) => (s.source !== 'plan' && s.amount > 0 ? [s] : []));
    const found = everyApp(l.apps).flatMap((app) => {
      const opened = recent.filter((v) => v.pkg === app.pkg).length;
      if (opened < OFTEN) return [];
      const its = names(app.name);
      const paid = rows.filter((s) => its(nameOf(s)));
      if (paid.length > opened / 2) return [];
      return [{ id: `visits:${app.pkg}`, kind: 'visits', about: `visits:${app.pkg}`, facts: { app: app.name, opened, paid: paid.length }, proof: ids(paid), go: `/category/${app.categoryId}` }];
    });
    return found.sort((a, b) => b.facts.opened - b.facts.paid - (a.facts.opened - a.facts.paid)).slice(0, 1);
  },
};
