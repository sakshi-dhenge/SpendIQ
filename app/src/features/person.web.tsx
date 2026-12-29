import { useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { didCopy } from '../i18n/did.ts';
import { keepCopy } from '../i18n/keep.ts';
import { placesCopy } from '../i18n/places.ts';
import { PEOPLE, peopleCopy } from '../i18n/people.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { justDid } from '../state/justDid.ts';
import { openPerson, personNow, putAside, useChanged, usePerson } from '../state/people.ts';
import { useStore } from '../state/store.ts';
import { Panel, T } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { c } from '../ui/tokens.ts';
import { ChoicePair } from './Renewal.tsx';
import { useStageState, WIDE } from './stageState.ts';

/** The way back to the first page, on a phone. On a laptop the same rows are always beside the app. */
export function ChangePerson() {
  const { lang, copy } = useCopy();
  const id = usePerson((x) => x.id);
  const demo = useStore((x) => x.demo);
  if (useWindowDimensions().width >= WIDE || PEOPLE.length < 2) return null;
  const who = peopleCopy[lang][id];
  return <Panel><Row first icon="calendar" title={copy.stage.change} note={demo ? `${who.name}: ${who.line}` : undefined} onPress={() => useStageState.setState({ choosing: true })} /></Panel>;
}

/** What to ask first, for the person whose month is open. */
export function useStarters(): string[] | undefined {
  const { lang } = useCopy();
  const id = usePerson((x) => x.id);
  return useStore((x) => x.demo) ? peopleCopy[lang][id].asks : undefined;
}

/** The same person's month from its beginning. It is there once something in it was changed. `told` where the line about what stays isn't beside it. */
export function StartAgain({ told }: { told?: boolean }) {
  const { lang, copy } = useCopy();
  const demo = useStore((x) => x.demo);
  const changed = useChanged();
  const [asking, setAsking] = useState(false);
  if (!demo || !changed) return null;
  const say = keepCopy[lang];
  const again = async () => {
    const opened = await openPerson(personNow() ?? 'sample', true);
    setAsking(false);
    justDid(opened ? say.begun : copy.stage.failed);
  };
  return (
    <Row title={say.again} note={told && !asking ? say.line : undefined} open={asking} onPress={() => setAsking(!asking)}>
      <T size="small" color={c.sub}>{didCopy[lang].wipes}</T>
      <ChoicePair lead choices={[{ label: placesCopy[lang].more.stay, onPress: () => setAsking(false) }, { label: didCopy[lang].restart, onPress: () => void again() }]} />
    </Row>
  );
}

/** Before they go on with their own money, so that the invented month is there when they come back. */
export const leaving = putAside;
/** From their own money to the sample month. */
export const toSample = async () => { await openPerson('sample'); };
