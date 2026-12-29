import { useWindowDimensions } from 'react-native';
import { PEOPLE, peopleCopy } from '../i18n/people.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { openPerson, personNow, usePerson } from '../state/people.ts';
import { useStore } from '../state/store.ts';
import { Panel } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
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

/** The same person's month from its beginning. */
export const startAgain = () => openPerson(personNow() ?? 'sample');
