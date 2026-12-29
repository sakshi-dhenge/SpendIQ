import { router } from 'expo-router';
import { useState } from 'react';
import type { Tell } from '../core/about.ts';
import { didCopy } from '../i18n/did.ts';
import { placesCopy } from '../i18n/places.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { justDid } from '../state/justDid.ts';
import { useStore } from '../state/store.ts';
import { T } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { c } from '../ui/tokens.ts';
import { ChoicePair } from './Renewal.tsx';
import { visitSample } from './start/visit.ts';

/** Only the live demo on the web has people to choose from, and keeps the month of each. `person.web.tsx` is that. */
export const useChangePerson = (): { title: string; value?: string; onPress: () => void } | undefined => undefined;
export const useStarters = (): string[] | undefined => undefined;
export const leaving = async () => {};
export const beginWith = async (_: Tell[]): Promise<boolean> => false;
export const lookAround = async () => {};
export const toSample = () => visitSample().then(() => router.replace('/'));

export function StartAgain(_: { told?: boolean }) {
  const { lang, copy } = useCopy();
  const { demo, resetDemo } = useStore();
  const [asking, setAsking] = useState(false);
  if (!demo) return null;
  const say = didCopy[lang];
  const again = () => { resetDemo(); setAsking(false); justDid(say.again); router.replace('/'); };
  return (
    <Row title={copy.more.reset} open={asking} onPress={() => setAsking(!asking)}>
      <T size="small" color={c.sub}>{say.wipes}</T>
      <ChoicePair lead choices={[{ label: placesCopy[lang].more.stay, onPress: () => setAsking(false) }, { label: say.restart, onPress: again }]} />
    </Row>
  );
}
