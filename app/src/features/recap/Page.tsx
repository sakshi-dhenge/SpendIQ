import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type ComponentType } from 'react';
import { View } from 'react-native';
import { recapOf, type Page, type PageKind, type Recap } from '../../brain/recap/index.ts';
import type { Ledger } from '../../brain/now.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { world } from '../../state/did.ts';
import { useRecapLooks } from '../../state/recap.ts';
import { useNow } from '../../state/store.ts';
import { c } from '../../ui/tokens.ts';
import { useRepeatFacts } from '../useRepeatFacts.ts';
import { edition } from '../../brain/recap/editor.ts';
import { askEditor, usePicks } from './words.ts';
import { badgeActs } from './acts.ts';
import { secondsFor } from './clock.ts';
import { drawable, toldBy, type Look, type PageProps } from './look.ts';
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

/** `page` counts from 1, and `look` opens one by name without keeping it. Both are for trying a look and for showing one. */
export default function RecapPage() {
  const asked = useLocalSearchParams<{ back?: string; look?: string; page?: string }>();
  const now = useNow();
  const repeats = useRepeatFacts(now);
  const read = useLooksRead();
  // It is told as it was when it opened: an answer or a new payment never moves the pages under their eyes.
  const [ledger] = useState(() => ({ ...world(), ...repeats }));
  const [recap] = useState(() => recapOf(ledger, now, whole(asked.back)));
  useEffect(() => { if (!recap) leave(); }, [recap]);
  if (!recap || !read) return <View style={{ flex: 1, backgroundColor: c.page }} />;
  return <InLook ledger={ledger} recap={recap} look={lookBy(asked.look)} now={now} start={whole(asked.page) - 1} />;
}

type Opened = { ledger: Ledger; recap: Recap; now: Date; start: number };
function InLook({ ledger, recap, look: forced, now, start }: Opened & { look?: Look }) {
  const [look] = useState<Look>(() => forced ?? lookBy(useRecapLooks.getState().draw(recap.id, drawable(LOOKS)))!);
  const { lang } = useCopy();
  const picks = usePicks(recap, lang, look.id);
  const [fixed, fix] = useState<Recap>();
  useEffect(() => { void askEditor(recap, lang, look.id); }, [recap, lang, look]);
  // Only the cover can gain a new set of inside pages. Once the reader moves, lock the order.
  const told = fixed ?? toldBy(look, edition(recap, picks));
  return <Told ledger={ledger} recap={told} onRead={() => fix(told)} look={look} now={now} start={start} />;
}

function Told({ ledger, recap, look, now, start, onRead }: Opened & { look: Look; onRead: () => void }) {
  const { lang } = useCopy();
  const ready = (look.useReady ?? always)();
  if (!ready) return <View style={{ flex: 1, backgroundColor: look.colours.page }}><StatusBar style={look.colours.dark ? 'light' : 'dark'} /></View>;
  const badges = badgeActs(ledger, now, recap, lang);
  const say = look.say as Record<PageKind, (page: Page, recap: Recap, lang: string) => string>;
  const colours = recap.pages.map((page) => look.coloursOf?.(page, recap) ?? look.colours);
  return (
    <Pager onRead={onRead} seconds={recap.pages.map(secondsFor)} words={(i) => say[recap.pages[i].is](recap.pages[i], recap, lang)} colours={colours} font={look.font} bleed={look.bleed} start={start} onClose={leave}>
      {(i, { restart, ...shown }) => {
        const [page, Drawn] = [recap.pages[i], look.pages[recap.pages[i].is] as ComponentType<PageProps>];
        return <Drawn {...shown} page={page} recap={recap} lang={lang} now={now} acts={{ ...(page.is === 'badge' && badges), restart }} />;
      }}
    </Pager>
  );
}
