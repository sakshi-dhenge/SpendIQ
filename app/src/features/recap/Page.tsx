import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type ComponentType } from 'react';
import { View } from 'react-native';
import { recapOf, type DecidePage, type Page, type PageKind, type Recap, type WorthPage } from '../../brain/recap/index.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { useAbout } from '../../state/about.ts';
import { world } from '../../state/did.ts';
import { useRecapLooks } from '../../state/recap.ts';
import { useNow } from '../../state/store.ts';
import { c } from '../../ui/tokens.ts';
import { useRepeatFacts } from '../useRepeatFacts.ts';
import { aheadActs, useDecide, useWaits, useWorth } from './acts.ts';
import { secondsFor } from './clock.ts';
import { drawable, type Look, type PageProps } from './look.ts';
import { lookBy, LOOKS } from './looks.ts';
import { Pager } from './Pager.tsx';

const always = () => true;
const leave = () => { if (router.canGoBack()) router.back(); else router.replace('/'); };
const whole = (x: string | undefined) => Math.max(0, Math.round(Number(x)) || 0);

function useLooksRead() {
  const [read, set] = useState(() => useRecapLooks.persist.hasHydrated());
  useEffect(() => (read ? undefined : useRecapLooks.persist.onFinishHydration(() => set(true))), [read]);
  return read;
}

type Any = Omit<PageProps, 'page' | 'acts'> & { page: Page; restart: () => void; Drawn: ComponentType<PageProps> };
function Worth({ restart, Drawn, ...rest }: Any & { page: WorthPage }) {
  return <Drawn {...rest} acts={{ ...useWorth(rest.page), restart }} />;
}
function Decide({ restart, Drawn, ...rest }: Any & { page: DecidePage }) {
  const { opened } = useRepeatFacts(rest.now);
  // The phone tells when the app was last opened a moment after the recap is there.
  const at = opened[rest.page.charge.key] ?? rest.page.opened;
  return <Drawn {...rest} page={{ ...rest.page, ...(at && { opened: at }) }} acts={{ ...useDecide(rest.page), restart }} />;
}
function OnePage(x: Any) {
  if (x.page.is === 'worth') return <Worth {...x} page={x.page} />;
  if (x.page.is === 'decide') return <Decide {...x} page={x.page} />;
  const { restart, Drawn, ...rest } = x;
  return <Drawn {...rest} acts={{ ...(x.page.is === 'ahead' && aheadActs(x.page)), restart }} />;
}

/** `page` counts from 1, and `look` opens one by name without keeping it. Both are for trying a look and for showing one. */
export default function RecapPage() {
  const asked = useLocalSearchParams<{ back?: string; look?: string; page?: string }>();
  const now = useNow();
  const repeats = useRepeatFacts(now);
  const read = useLooksRead();
  // It is told as it was when it opened: an answer or a new payment never moves the pages under their eyes.
  const [recap] = useState(() => { const { verdicts, book } = useAbout.getState(); return recapOf({ ...world(), ...repeats, verdicts, removed: book.removed }, now, whole(asked.back)); });
  useEffect(() => { if (!recap) leave(); }, [recap]);
  if (!recap || !read) return <View style={{ flex: 1, backgroundColor: c.page }} />;
  return <InLook recap={recap} look={lookBy(asked.look)} now={now} start={whole(asked.page) - 1} />;
}

function InLook({ recap, look: forced, now, start }: { recap: Recap; look?: Look; now: Date; start: number }) {
  const [look] = useState<Look>(() => forced ?? lookBy(useRecapLooks.getState().draw(recap.id, drawable(LOOKS)))!);
  return <Told recap={recap} look={look} now={now} start={start} />;
}

function Told({ recap, look, now, start }: { recap: Recap; look: Look; now: Date; start: number }) {
  const { lang } = useCopy();
  const ready = (look.useReady ?? always)();
  const waits = useWaits(recap.pages);
  if (!ready) return <View style={{ flex: 1, backgroundColor: look.colours.page }} />;
  const say = look.say as Record<PageKind, (page: Page, recap: Recap, lang: string) => string>;
  return (
    <>
      <StatusBar style={look.dark ? 'light' : 'dark'} />
      <Pager seconds={recap.pages.map(secondsFor)} waits={waits} words={(i) => say[recap.pages[i].is](recap.pages[i], recap, lang)} colours={look.colours} font={look.font} start={start} onClose={leave}>
        {(i, shown) => <OnePage {...shown} page={recap.pages[i]} recap={recap} lang={lang} now={now} Drawn={look.pages[recap.pages[i].is] as ComponentType<PageProps>} />}
      </Pager>
    </>
  );
}
