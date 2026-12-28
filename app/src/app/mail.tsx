import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { clock, shortDate } from '../core/format.ts';
import { onlyMail } from '../core/money.ts';
import { paidOf } from '../core/share.ts';
import { mailCopy } from '../i18n/mail.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { justDid } from '../state/justDid.ts';
import { useMail } from '../state/mail.ts';
import { useStore } from '../state/store.ts';
import { Amount, Badge, Button, Chip, feedback, T } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { Sheet } from '../ui/Sheet.tsx';
import { c } from '../ui/tokens.ts';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
/** Of the payments only an email told, the latest few. */
const SHOWN = 3;

/** Asks to read the bank's emails, then shows what was opened and how to stop. */
export default function MailSheet() {
  const account = useMail((s) => s.account);
  const tall = useWindowDimensions().height;
  return <Sheet onClose={leave}><ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: tall * 0.8 }}>{account ? <Connected /> : <Ask />}</ScrollView></Sheet>;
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

function Connected() {
  const { account, opened, forged, busy, added, lapsed, trouble, readAt, connect, stop } = useMail();
  const { spends, demo } = useStore();
  const { lang } = useCopy();
  const say = mailCopy[lang];
  const found = useMemo(() => spends.filter(onlyMail).sort((a, b) => b.at.localeCompare(a.at)), [spends]);
  const all = Object.values(opened).reduce((n, x) => n + x, 0) + forged;
  const end = (remove: boolean) => {
    feedback('confirm');
    justDid(remove ? say.removed(stop(true)) : (stop(), say.stopped));
    leave();
  };
  return (
    <>
      <View accessibilityLiveRegion="polite" style={{ paddingBottom: 8 }}>
        <T size="title" w="s" accessibilityRole="header">{lapsed ? say.lapsed.title : busy ? say.reading : found.length ? say.added(found.length) : say.added(0)}</T>
        <T color={c.sub} style={{ paddingTop: 4 }}>{lapsed ? (trouble ? say.ask.trouble[trouble.why](trouble.code) : say.lapsed.note) : trouble ? say.row.failed : busy ? say.opened(all) : added || found.length ? account : say.later}</T>
      </View>
      {lapsed ? <Button label={say.row.again} disabled={busy} onPress={() => { feedback('confirm'); void connect(); }} style={{ marginBottom: 8 }} /> : null}
      {found.slice(0, SHOWN).map((s, i) => <Row key={s.id} first={!i} title={s.place?.name ?? s.merchant} note={shortDate(new Date(s.at), lang)} right={<Amount value={paidOf(s)} w="s" />} />)}
      {forged ? <Row icon={<Badge icon="shield" />} title={say.forged(forged)} note={say.forgedNote} /> : null}
      {readAt && !busy && !lapsed ? <T size="small" color={c.sub} style={{ paddingTop: 12 }}>{[`${say.row.on(clock(new Date(readAt), lang))}${lang === 'hi-IN' ? '।' : '.'}`, ...(demo ? [] : [say.hourly])].join(' ')}</T> : null}
      {all && !busy ? <T size="small" color={c.sub} style={{ paddingTop: 12 }}>{say.all(all, [...Object.entries(opened).map(([bank, n]) => `${bank} ${n}`), ...(forged ? [`${say.unsure} ${forged}`] : [])].join(', '))}</T> : null}
      <View style={{ gap: 8, paddingTop: 16 }}>
        {demo ? null : <Button kind="soft" label={say.google} onPress={() => void Linking.openURL('https://myaccount.google.com/connections')} />}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Chip label={say.stop} onPress={() => end(false)} />
          {found.length ? <Chip label={say.remove} onPress={() => end(true)} /> : null}
        </View>
      </View>
    </>
  );
}
