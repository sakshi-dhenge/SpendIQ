import { router } from 'expo-router';
import { useMemo } from 'react';
import { isDue, recapOf, type Recap } from '../../brain/recap/index.ts';
import { monthName } from '../../core/format.ts';
import { dayKey } from '../../core/money.ts';
import { recapCopy } from '../../i18n/recap.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { useDid, world } from '../../state/did.ts';
import { useNow, useStore } from '../../state/store.ts';
import { Panel } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { PastStory } from '../story/Row.tsx';
import { useRepeatFacts } from '../useRepeatFacts.ts';

/** The recap of a month when it is worth offering: any month that is over, and this one from the 25th. */
export function useRecapOffer(back: number): Recap | undefined {
  const now = useNow();
  const s = useStore();
  const did = useDid();
  const repeats = useRepeatFacts(now);
  return useMemo(() => (isDue(now, back) ? recapOf({ ...world(), ...repeats }, now, back) : undefined), [s, did, repeats, dayKey(now), back]);
}

export function RecapRow({ recap }: { recap: Recap }) {
  const { lang } = useCopy();
  const say = recapCopy[lang];
  return <Row first icon="calendar" title={say.row(monthName(recap.at, lang), recap.soFar)} note={say.rowNote} onPress={() => router.push({ pathname: '/recap', params: { back: recap.back } })} />;
}

/** At the top of a month that is over. Where a recap has too little to tell, the story of the month may still have enough. */
export function PastRecap({ back }: { back: number }) {
  const recap = useRecapOffer(back);
  return recap ? <Panel><RecapRow recap={recap} /></Panel> : <PastStory back={back} />;
}
