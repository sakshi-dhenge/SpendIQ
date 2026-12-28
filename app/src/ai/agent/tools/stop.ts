import { longDate, rupees } from '../../../core/format.ts';
import { canStop, running, type Upcoming } from '../../../core/repeats.ts';
import { plain, serviceFor } from '../../../core/subscriptions.ts';
import { brandIn } from '../../../core/where.ts';
import { agentCopy } from '../../../i18n/agent.ts';
import { coachCopy } from '../../../i18n/coach.ts';
import type { World } from '../context.ts';
import type { Read } from '../phone.ts';

/** "How do I stop Netflix?" The way out of a regular charge is a page of the app already, so the answer goes there. */

const STOP = /\b(?:cancel|stop|end|unsubscribe|get rid of)\b|\bband\b|\bradd\b|बंद|रद्द/i;
/** What it would do, whether to, and a reminder to do it later are other questions. */
const THINKS = /\bremind\w*|\byaad\b|याद|आठवण|\bif\b|\bshould\b|\bwhat happens\b|\bagar\b|\bjar\b|\bsave\b|अगर|जर |चाहिए|बचेग|वाचेल|पाहिजे/i;

const named = (heard: string, u: Upcoming) => {
  const said = ` ${plain(heard)} `;
  const service = serviceFor(u.merchant);
  const name = service?.name ?? u.merchant;
  const brand = brandIn(heard);
  return (!!brand && serviceFor(brand) === service && !!service) || said.includes(` ${plain(name)} `) || said.includes(` ${plain(name).split(' ')[0]} `);
};
export function stopIn(heard: string, l: World, now: Date): Read | undefined {
  if (!STOP.test(heard) || THINKS.test(heard)) return undefined;
  const u = running(l.spends, now, l.choices).find((x) => canStop(x, l.profile.rent) && named(heard, x));
  if (!u) {
    // Paid some other way, or by somebody else, it can still be cancelled in the same place.
    const service = serviceFor(brandIn(heard) ?? plain(heard));
    return service && !service.store ? { name: 'look', args: { as: 'repeats', period: 'this_month' }, run: async ({ id, lang }) => {
      const say = agentCopy[lang];
      return {
        text: `No regular payment to ${service.name} was seen, so say that. Its own cancel page is ready under your words, and one tap opens it. Nothing is cancelled yet.`,
        card: { id, is: 'done', line: say.stop.page(service.name), tap: { do: 'open', url: service.cancel, label: say.stop.go(service.name) } },
        say: say.stop.unseen(service.name),
      };
    } } : undefined;
  }
  return {
    name: 'look', args: { as: 'repeats', period: 'this_month' }, run: async ({ id, lang }) => {
      const service = serviceFor(u.merchant);
      const name = service?.name ?? u.merchant;
      const say = agentCopy[lang].stop;
      const [amount, date] = [rupees(u.amount), longDate(u.on, lang)];
      const how = coachCopy['en-IN'].cards.debit.howBody(name);
      return {
        text: `${name}, ${amount}, goes next on ${longDate(u.on, 'en-IN')}. To stop it: ${service ? `the button under your words opens ${name}'s own cancel page, and the app asks afterwards if it went through` : how} Say it in one or two sentences: tap the button, and do it before that day. Nothing is cancelled yet.`,
        card: { id, is: 'answer', a: { headline: say.go(name), after: say.next(amount, date), fraction: 0, tone: 'plain', text: '', open: `/repeats?of=${encodeURIComponent(u.key)}` } },
        say: say.say(name, amount, date),
      };
    },
  };
}
