import { router } from 'expo-router';
import type { Recap } from '../../brain/recap/index.ts';
import { waysOf } from '../../brain/ways.ts';
import type { Ledger } from '../../brain/now.ts';
import { monthName } from '../../core/format.ts';
import type { Lang } from '../../core/types.ts';
import { recapCopy } from '../../i18n/recap.ts';
import { storyCopy } from '../../i18n/story.ts';
import type { Choice } from '../Renewal.tsx';

export function badgeActs(l: Ledger, now: Date, recap: Recap, lang: Lang): { plan?: Choice; ways?: Choice } {
  const plan = storyCopy[lang].plan(monthName(new Date(recap.at.getFullYear(), recap.at.getMonth() + 1, 1), lang));
  return {
    // The month after an earlier one is already here, so there is nothing to plan.
    ...(recap.soFar && { plan: { label: plan.label, onPress: () => router.replace({ pathname: '/ask', params: { q: plan.ask } }) } }),
    ...(waysOf(l, now).length && { ways: { label: recapCopy[lang].ways, onPress: () => router.push('/ways') } }),
  };
}
