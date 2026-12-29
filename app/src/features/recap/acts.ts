import { router } from 'expo-router';
import { useMemo } from 'react';
import { answerTo, type AheadPage, type DecidePage, type Page, type WorthPage } from '../../brain/recap/index.ts';
import { standing, type Standing } from '../../core/repeats.ts';
import { answerWorth, takeWorthBack } from '../../state/worth.ts';
import { useAbout } from '../../state/about.ts';
import { useRepeatChoices } from '../../state/repeats.ts';
import { feedback } from '../../ui/kit.tsx';
import { useRenewal } from '../Renewal.tsx';

const isOpen = (s: Standing) => s === 'open' || s === 'asking';

/** Which pages are still waiting for an answer. */
export function useWaits(pages: Page[]): boolean[] {
  const verdicts = useAbout((s) => s.verdicts);
  const choices = useRepeatChoices((s) => s.choices);
  return useMemo(() => pages.map((p) => (p.is === 'worth' ? answerTo(p, verdicts) === undefined : p.is === 'decide' && isOpen(standing(p.charge, choices)))), [pages, verdicts, choices]);
}

export function useWorth(page: WorthPage) {
  const answer = useAbout((s) => answerTo(page, s.verdicts));
  return { answer, say: (worth: boolean) => { feedback('confirm'); answerWorth(page, worth); }, change: () => takeWorthBack(page) };
}

export function useDecide({ charge }: DecidePage) {
  const now = useRepeatChoices((s) => standing(charge, s.choices));
  return { standing: now, ...useRenewal(charge, now === 'asking') };
}

export const aheadActs = (page: AheadPage) => (page.ways ? { ways: () => router.push('/ways') } : {});
