import { mayStop, monthlyTotal, standing, upcoming, type Upcoming } from '../../core/repeats.ts';
import { chargesOf, planName } from './look.ts';
import type { Rule } from './types.ts';

/**
 * Plans that do the same job. Prime is left out because it is mostly paid for delivery, and YouTube because the bank doesn't
 * say whether it is Premium or a channel's membership.
 */
const JOBS: [job: string, plans: RegExp][] = [
  ['music', /spotify|apple music|saavn|gaana|\bmusic\b/i],
  ['video', /netflix|hotstar|sony ?liv|zee ?5|apple tv|crunchyroll|video streaming/i],
  ['storage', /google one|icloud|dropbox|onedrive|cloud storage/i],
  ['ai', /chatgpt|openai|claude|anthropic|perplexity|gemini/i],
];

/** What a plan is for, when its name says so. */
export const jobOf = (name: string) => JOBS.find(([, plans]) => plans.test(name))?.[0];

/** Two or more running plans for one job. */
export const twice: Rule = {
  kind: 'twice',
  look(l, now) {
    // One they chose to keep this time, or are cancelling now, is decided already.
    const open = upcoming(l.spends, now).filter((u) => standing(u, l.choices) === 'open' && mayStop(u, l.profile.rent));
    return JOBS.flatMap(([job, plans]) => {
      const found = [...new Map(open.filter((u) => plans.test(planName(u))).map((u): [string, Upcoming] => [planName(u), u])).values()].sort((a, b) => monthlyTotal([b]) - monthlyTotal([a]));
      if (found.length < 2) return [];
      const least = found.at(-1)!;
      const saves = monthlyTotal([least]);
      return [{ id: `twice:${job}`, kind: 'twice', about: least.key, facts: { job, count: found.length, names: found.map(planName).join(', '), all: monthlyTotal(found), least: planName(least), saves }, saves, proof: found.flatMap((u) => chargesOf(u, l.spends).at(-1)?.id ?? []), go: '/repeats' }];
    });
  },
};
