import { router } from 'expo-router';
import { useMemo } from 'react';
import type { AheadPage, DecidePage, Page, Recap } from '../../brain/recap/index.ts';
import { monthName } from '../../core/format.ts';
import { standing, type Standing } from '../../core/repeats.ts';
import type { Lang } from '../../core/types.ts';
import { recapCopy } from '../../i18n/recap.ts';
import { storyCopy } from '../../i18n/story.ts';
import { useRepeatChoices } from '../../state/repeats.ts';
import { useRenewal, type Choice } from '../Renewal.tsx';

const isOpen = (s: Standing) => s === 'open' || s === 'asking';

/** Which pages are still waiting for an answer. */
export function useWaits(pages: Page[]): boolean[] {
  const choices = useRepeatChoices((s) => s.choices);
  return useMemo(() => pages.map((p) => p.is === 'decide' && isOpen(standing(p.charge, choices))), [pages, choices]);
}

export function useDecide({ charge }: DecidePage) {
  const now = useRepeatChoices((s) => standing(charge, s.choices));
  return { standing: now, ...useRenewal(charge, now === 'asking') };
}

type Next = { plan?: Choice; ways?: Choice };
export function aheadActs(page: AheadPage, recap: Recap, lang: Lang): Next {
  const plan = storyCopy[lang].plan(monthName(new Date(recap.at.getFullYear(), recap.at.getMonth() + 1, 1), lang));
  return {
    // The month after an earlier one is already here, so there is nothing to plan.
    ...(recap.soFar && { plan: { label: plan.label, onPress: () => router.replace({ pathname: '/ask', params: { q: plan.ask } }) } }),
    ...(page.ways && { ways: { label: recapCopy[lang].ways, onPress: () => router.push('/ways') } }),
  };
}
