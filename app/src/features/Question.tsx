import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { URGENT, type NowCard } from '../brain/now.ts';
import { homeQuestion } from '../brain/question.ts';
import { clock, rupees } from '../core/format.ts';
import { categoryState, dayKey } from '../core/money.ts';
import { paidOf } from '../core/share.ts';
import type { Spend } from '../core/types.ts';
import { questionLine } from '../i18n/about.ts';
import { knowCopy } from '../i18n/know.ts';
import { categoryWords } from '../i18n/words.ts';
import { Strip } from '../moment/Strip.tsx';
import { barsPerPart, QUIET } from '../moment/strip.ts';
import { useAbout } from '../state/about.ts';
import { useQuestion } from '../state/question.ts';
import { useStore } from '../state/store.ts';
import { T, useReducedMotion } from '../ui/kit.tsx';
import { NightButton, Rise } from '../ui/night.tsx';
import { night } from '../ui/tokens.ts';
import { DarkCard, DarkRow, DarkTitle } from './Dark.tsx';

/** Where today's question goes on Home, if there is one. Choosing it counts as asking, so it waits until Home is in view. */
export function useHomeQuestion(cards: NowCard[], now: Date): 'lead' | 'under' | undefined {
  const { spends, categories, ready } = useStore();
  const { book } = useAbout();
  const { shown, answer, show } = useQuestion();
  const focused = useIsFocused();
  const urgent = (cards[0]?.score ?? 0) >= URGENT;
  const today = dayKey(now);
  const open = shown?.day === today && (!shown.closed || !!answer) && spends.some((s) => s.id === shown.q.spendId);
  const loaded = ready && useAbout.persist.hasHydrated() && useQuestion.persist.hasHydrated();
  const fresh = open || !loaded || !focused ? undefined : homeQuestion({ spends, categories }, book, now, { urgent, last: shown?.q.spendId });
  useEffect(() => { if (fresh) show(fresh); }, [fresh?.spendId, fresh?.kind]);
  if (!open || (urgent && shown.q.kind === 'worth')) return undefined;
  return urgent ? 'under' : 'lead';
}

export function Question({ now }: { now: Date }) {
  const { shown, answer, reply, undo, done } = useQuestion();
  const spend = useStore((s) => s.spends.find((x) => x.id === shown?.q.spendId));
  const lang = useStore((s) => s.profile.lang);
  const still = useReducedMotion();
  if (!shown || !spend) return null;
  const t = knowCopy[lang].ask;
  const { q } = shown;
  const is = answer?.is;
  const at = new Date(spend.at);
  const when = dayKey(at) !== dayKey(now) ? t.when.yesterday : now.getTime() - at.getTime() < 3_600_000 ? t.when.now : clock(at, lang);
  const [title, body] =
    is === 'later' ? [t.noProblem, t.noProblemBody]
    : is && 'worth' in is ? (is.worth ? [t.wasWorth, t.wasWorthBody] : [t.wasNot, t.wasNotBody])
    : q.kind === 'worth' ? [t.worth(q.subject, paidOf(spend)), t.worthWhy] : [];
  return (
    <DarkCard>
      {q.kind === 'splits' ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <T size="small" color={night.sub} style={{ flexShrink: 1 }} numberOfLines={2}>{`${spend.merchant}, ${when}`}</T>
          <T size="small" color={night.sub}>{rupees(paidOf(spend))}</T>
        </View>
      ) : <T size="small" color={night.sub}>{when.charAt(0).toUpperCase() + when.slice(1)}</T>}
      {q.kind === 'splits' && is !== 'later' ? <Splits spend={spend} usual={q.usual} now={now} /> : (
        <Rise key={title} still={still}><View style={{ gap: 6 }}><DarkTitle>{title!}</DarkTitle><T color={night.sub}>{body}</T></View></Rise>
      )}
      {is ? (
        <DarkRow><NightButton flex={1} label={t.undo} onPress={undo} /><NightButton flex={1} label={t.good} kind="light" onPress={done} /></DarkRow>
      ) : q.kind === 'worth' ? (
        <View style={{ gap: 8 }}>
          <DarkRow><NightButton flex={1} label={t.no} onPress={() => reply({ worth: false })} /><NightButton flex={1} label={t.yes} onPress={() => reply({ worth: true })} /></DarkRow>
          <Later label={t.later} onPress={() => reply('later')} />
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          {q.again ? <DarkRow><NightButton flex={1} label={t.again(q.again)} kind="light" onPress={() => reply({ people: q.again! })} /></DarkRow> : null}
          <DarkRow>
            {[1, 2, 3].filter((n) => n !== q.again).map((n) => <NightButton flex={1} key={n} label={n === 1 ? t.mine : t.ofUs(n)} onPress={() => reply({ people: n })} />)}
          </DarkRow>
          <Later label={t.later} onPress={() => reply('later')} />
        </View>
      )}
    </DarkCard>
  );
}

const Later = ({ label, onPress }: { label: string; onPress: () => void }) => <DarkRow><NightButton flex={1} label={label} onPress={onPress} /></DarkRow>;

/** The question and its answer around one drawing, which stays in place and moves when only their part counts. */
function Splits({ spend, usual, now }: { spend: Spend; usual: number; now: Date }) {
  const { spends, categories, profile: { lang } } = useStore();
  const still = useReducedMotion();
  const [width, setWidth] = useState(0);
  const copy = knowCopy[lang].ask;
  const c = categories.find((k) => k.id === spend.categoryId);
  if (!c) return null;
  const w = categoryWords(lang, c);
  const b = categoryState(c, spends, now);
  const people = spend.shared?.people;
  const title = !people ? questionLine({ id: '', key: 'splits', subject: c.id }, lang, categories).title : people === 1 ? copy.allYours : copy.yourPart(spend.amount);
  const body = !people ? copy.usual(usual) : people === 1 ? copy.allYoursBody(w) : b.left < 0 ? copy.over(w, -b.left) : copy.leaves(w, b.left);
  const parts = [
    { v: b.spent - spend.amount, colour: QUIET, text: copy.before },
    { v: spend.amount, colour: night.ink, text: copy.order },
    { v: b.left, colour: night.ring, text: copy.left },
  ].filter((p) => p.v > 0);
  const bars = barsPerPart(parts);
  const marks = parts.map((p, i) => ({ text: p.text, bar: bars.slice(0, i).reduce((n, x) => n + x, 0), end: p.text === copy.left }));
  return (
    <>
      <Rise key={title} still={still}><DarkTitle>{title}</DarkTitle></Rise>
      <View accessible accessibilityLabel={parts.map((p) => `${p.text} ${rupees(p.v)}`).join(', ')} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width ? <Strip mode={{ m: 'split', parts }} width={width} marks={marks} still={still} /> : null}
      </View>
      <Rise key={body} still={still}><T color={night.sub}>{body}</T></Rise>
    </>
  );
}
