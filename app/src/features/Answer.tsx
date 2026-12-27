import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import type { AskAnswer } from '../core/ask.ts';
import { coachCopy } from '../i18n/coach.ts';
import { homeCopy } from '../i18n/home.ts';
import { planCopy } from '../i18n/plan.ts';
import { whereCopy } from '../i18n/where.ts';
import { T } from '../ui/kit.tsx';
import { NightButton } from '../ui/night.tsx';
import { c } from '../ui/tokens.ts';
import { useTone } from '../ui/tone.ts';
import type { Talk } from './useTalk.ts';

/** One answer: the amount or the sentence first, then what it means. */
export function Headline({ a, small }: { a: AskAnswer; small?: boolean }) {
  const tone = useTone();
  const big = a.after ? (small ? 36 : 64) : small ? 22 : 30;
  return (
    <View style={{ gap: 2 }}>
      <T w="s" color={a.tone === 'low' ? tone.low : tone.ink} style={{ fontSize: big, lineHeight: Math.round(big * (a.after ? 1.1 : 1.22)), letterSpacing: -big * (a.after ? 0.045 : 0.032) }}>{a.headline}</T>
      {a.after ? <T w="m" color={tone.ink} style={{ fontSize: 17, lineHeight: 23 }}>{a.after}</T> : null}
    </View>
  );
}
export function Details({ a }: { a: AskAnswer }) {
  const tone = useTone();
  if (!a.text && !a.lines?.length) return null;
  return (
    <View style={{ gap: 8 }}>
      {a.lines?.map((x) => <T key={x} w="m" color={tone.ink} style={{ fontSize: 17, lineHeight: 25 }}>{x}</T>)}
      {a.text ? <T color={tone.ink} style={{ fontSize: 17, lineHeight: 25 }}>{a.text}</T> : null}
    </View>
  );
}

/** What else was asked, the way back, and where to do something about it. */
export function Others({ talk: { a, also, done, reply, shopsToo, stop, takeBack, thenShops } }: { talk: Talk }) {
  const pages = [...new Set([a, ...also].flatMap((x) => x?.open ?? []))];
  return (
    <>
      {also.map((x, i) => <View key={i} style={{ borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.edge, paddingTop: 20, gap: 12 }}><Headline a={x} small /><Details a={x} /></View>)}
      {done || pages.length || shopsToo ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingTop: 4 }}>
          {done ? <NightButton label={planCopy[reply].undo} onPress={takeBack} /> : null}
          {pages.map((to) => <NightButton key={to} label={to === '/where' ? whereCopy[reply].all : coachCopy[reply].cards.debit.action} onPress={() => { stop(); router.push(to); }} />)}
          {shopsToo ? <NightButton label={homeCopy[reply].thenShops} onPress={thenShops} /> : null}
        </View>
      ) : null}
    </>
  );
}
