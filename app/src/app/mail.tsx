import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { clock, shortDate } from '../core/format.ts';
import { onlyMail } from '../core/money.ts';
import { paidOf } from '../core/share.ts';
import { mailCopy } from '../i18n/mail.ts';
import { payeeName } from '../i18n/payee.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { justDid } from '../state/justDid.ts';
import { MOST_INBOXES, useMail, type Inbox } from '../state/mail.ts';
import { useStore } from '../state/store.ts';
import { Amount, Badge, Button, Chip, feedback, T, useReducedMotion } from '../ui/kit.tsx';
import { RevealContext, usePageReveal } from '../ui/reveal.ts';
import { Row } from '../ui/Row.tsx';
import { Sheet } from '../ui/Sheet.tsx';
import { c } from '../ui/tokens.ts';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
/** Of the payments only an email told, the latest few. */
const SHOWN = 3;

/** Asks to read the bank's emails, then shows what was opened and how to stop. */
export default function MailSheet() {
  const any = useMail((s) => s.inboxes.length > 0);
  // A wide window draws a phone of its own, which is shorter than the window can be.
  const tall = Math.min(useWindowDimensions().height, 844);
  const y = useSharedValue(0);
  const { ref, reveal, letGo } = usePageReveal(y, useReducedMotion());
  const onScroll = useAnimatedScrollHandler({ onScroll: (e) => { y.value = e.contentOffset.y; }, onBeginDrag: letGo });
  return (
    <Sheet onClose={leave}>
      <Animated.ScrollView ref={ref} onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} style={{ maxHeight: tall * 0.8 }}>
        <RevealContext.Provider value={reveal}>{any ? <Connected /> : <Ask />}</RevealContext.Provider>
      </Animated.ScrollView>
    </Sheet>
  );
}

function Ask() {
  const { busy, trouble, connect, decline } = useMail();
  const demo = useStore((s) => s.demo);
  const { lang } = useCopy();
  const say = mailCopy[lang].ask;
  return (
    <>
      <T size="title" w="s" accessibilityRole="header">{say.title}</T>
      <T style={{ paddingTop: 8, paddingBottom: 8 }}>{say.why}</T>
      {say.points.map(([title, note], i) => <Row key={title} first={!i} title={title} note={note} />)}
      <T size="small" color={trouble ? c.low : c.sub} accessibilityLiveRegion="polite" style={{ paddingTop: 8 }}>{trouble ? say.trouble[trouble.why](trouble.code) : say.google}</T>
      <View style={{ gap: 8, paddingTop: 16 }}>
        <Button label={demo ? say.sample : say.choose} disabled={busy} onPress={() => { feedback('confirm'); void connect(); }} />
        <Button kind="soft" label={say.no} onPress={() => { decline(); leave(); }} />
      </View>
    </>
  );
}

const sum = (counts: number[]) => counts.reduce((n, x) => n + x, 0);

/** One account: when it was read, and a tap away, what was opened and how to stop. */
function Account({ inbox, first, open, onOpen }: { inbox: Inbox; first: boolean; open: boolean; onOpen: () => void }) {
  const { busy, connect, stop } = useMail();
  const { demo } = useStore();
  const { lang } = useCopy();
  const say = mailCopy[lang];
  const { account, opened, forged, lapsed, readAt } = inbox;
  const all = sum(Object.values(opened)) + forged;
  const end = (remove: boolean) => {
    feedback('confirm');
    justDid(remove ? say.removed(stop(account, true)) : (stop(account), say.stopped));
    if (!useMail.getState().inboxes.length) leave();
  };
  const note = lapsed ? say.lapsed.title : readAt && !busy ? say.row.on(clock(new Date(readAt), lang)) : busy ? say.opened(all) : say.row.failed;
  return (
    <Row
      first={first} icon="mail" title={account} note={note} label={`${account}. ${note}`} open={open} onPress={onOpen}
      act={lapsed ? <Chip label={say.row.again} disabled={busy} onPress={() => { feedback('confirm'); void connect(account); }} /> : undefined}>
      {all ? <T size="small" color={c.sub}>{say.all(all, [...Object.entries(opened).map(([bank, n]) => `${bank} ${n}`), ...(forged ? [`${say.unsure} ${forged}`] : [])].join(', '))}</T> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Chip label={say.stop} onPress={() => end(false)} />
        {all ? <Chip label={say.remove} onPress={() => end(true)} /> : null}
        {demo ? null : <Chip label={say.google} onPress={() => void Linking.openURL('https://myaccount.google.com/connections')} />}
      </View>
    </Row>
  );
}

function Connected() {
  const { inboxes, busy, trouble, connect } = useMail();
  const { spends, demo } = useStore();
  const { lang } = useCopy();
  const say = mailCopy[lang];
  const [open, setOpen] = useState<string>();
  const found = useMemo(() => spends.filter(onlyMail).sort((a, b) => b.at.localeCompare(a.at)), [spends]);
  const forged = sum(inboxes.map((x) => x.forged));
  const all = sum(inboxes.flatMap((x) => Object.values(x.opened))) + forged;
  const lapsed = inboxes.every((x) => x.lapsed);
  return (
    <>
      <View accessibilityLiveRegion="polite" style={{ paddingBottom: 8 }}>
        <T size="title" w="s" accessibilityRole="header">{lapsed ? say.lapsed.title : busy ? say.reading : say.added(found.length)}</T>
        <T color={c.sub} style={{ paddingTop: 4 }}>{trouble ? (trouble.why === 'closed' && !lapsed ? say.row.failed : say.ask.trouble[trouble.why](trouble.code)) : lapsed ? say.lapsed.note : busy ? say.opened(all) : say.later}</T>
      </View>
      {found.slice(0, SHOWN).map((s, i) => <Row key={s.id} first={!i} title={payeeName(s.place?.name ?? s.merchant, lang)} note={shortDate(new Date(s.at), lang)} right={<Amount value={paidOf(s)} w="s" />} />)}
      {forged ? <Row icon={<Badge icon="shield" />} title={say.forged(forged)} note={say.forgedNote} /> : null}
      <View style={{ paddingTop: 16 }}>
        {inboxes.map((x, i) => <Account key={x.account} inbox={x} first={!i} open={open === x.account} onOpen={() => setOpen(open === x.account ? undefined : x.account)} />)}
        {inboxes.length < MOST_INBOXES ? <Row icon="add" title={say.another} note={say.anotherNote} onPress={busy ? undefined : () => { feedback('confirm'); void connect(); }} /> : null}
      </View>
      {demo ? null : <T size="small" color={c.sub} style={{ paddingTop: 12 }}>{say.hourly}</T>}
    </>
  );
}
