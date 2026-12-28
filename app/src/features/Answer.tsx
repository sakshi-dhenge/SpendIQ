import { router } from 'expo-router';
import { View } from 'react-native';
import type { AskAnswer } from '../core/ask.ts';
import { accountCopy } from '../i18n/accounts.ts';
import { coachCopy } from '../i18n/coach.ts';
import { knowCopy } from '../i18n/know.ts';
import { homeCopy } from '../i18n/home.ts';
import { planCopy } from '../i18n/plan.ts';
import { waysCopy } from '../i18n/ways.ts';
import { whereCopy } from '../i18n/where.ts';
import { Hair, T } from '../ui/kit.tsx';
import { NightButton } from '../ui/night.tsx';
import { useTone } from '../ui/tone.ts';
import type { Talk } from './useTalk.ts';

/** One answer: the amount or the sentence first, then what it means. */
export function Headline({ a, small }: { a: AskAnswer; small?: boolean }) {
  const tone = useTone();
  return (
    <View>
      <T size={a.after ? (small ? 'title' : 'hero') : small ? 'h1' : 'title'} w="s" color={a.tone === 'low' ? tone.low : tone.ink}>{a.headline}</T>
      {a.after ? <T w="m" color={tone.ink}>{a.after}</T> : null}
    </View>
  );
}
export function Details({ a }: { a: AskAnswer }) {
  const tone = useTone();
  if (!a.text && !a.lines?.length) return null;
  return (
    <View style={{ gap: 8 }}>
      {a.lines?.map((x) => <T key={x} w="m" color={tone.ink}>{x}</T>)}
      {a.text ? <T color={tone.ink}>{a.text}</T> : null}
    </View>
  );
}

/** What else was asked, the way back, and where to do something about it. */
export function Others({ talk: { a, also, done, reply, shopsToo, stop, takeBack, thenShops } }: { talk: Talk }) {
  const pages = [...new Set([a, ...also].flatMap((x) => x?.open ?? []))];
  return (
    <>
      {also.map((x, i) => <View key={i} style={{ paddingTop: 16, gap: 12 }}><Hair /><Headline a={x} small /><Details a={x} /></View>)}
      {done || pages.length || shopsToo ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 4 }}>
          {done ? <NightButton label={planCopy[reply].undo} onPress={takeBack} /> : null}
          {pages.map((to) => <NightButton key={to} label={to === '/ways' ? waysCopy[reply].go : to === '/where' ? whereCopy[reply].all : to === '/repeats' ? coachCopy[reply].cards.debit.action : to === '/about' ? knowCopy[reply].title : accountCopy[reply].said.open} onPress={() => { stop(); router.push(to); }} />)}
          {shopsToo ? <NightButton label={homeCopy[reply].thenShops} onPress={thenShops} /> : null}
        </View>
      ) : null}
    </>
  );
}
