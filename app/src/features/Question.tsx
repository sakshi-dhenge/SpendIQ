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
import { barsPerPart } from '../moment/strip.ts';
import { useAbout } from '../state/about.ts';
import { useQuestion } from '../state/question.ts';
import { useStore } from '../state/store.ts';
import { T, useReducedMotion } from '../ui/kit.tsx';
import { Rise } from '../ui/night.tsx';
import { c } from '../ui/tokens.ts';
import { AskButton, AskCard, AskRow, AskTitle } from './AskCard.tsx';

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
    <AskCard>
      {q.kind === 'splits' ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <T size="small" color={c.sub} style={{ flexShrink: 1 }} numberOfLines={2}>{`${spend.merchant}, ${when}`}</T>
          <T size="small" color={c.sub}>{rupees(paidOf(spend))}</T>
        </View>
      ) : <T size="small" color={c.sub}>{when.charAt(0).toUpperCase() + when.slice(1)}</T>}
      {q.kind === 'splits' && is !== 'later' ? <Splits spend={spend} usual={q.usual} now={now} /> : (
        <Rise key={title} still={still}><View style={{ gap: 6 }}><AskTitle>{title!}</AskTitle><T color={c.sub}>{body}</T></View></Rise>
      )}
      {is ? (
        <AskRow><AskButton flex={1} label={t.undo} onPress={undo} /><AskButton flex={1} label={t.good} main onPress={done} /></AskRow>
      ) : q.kind === 'worth' ? (
        <View style={{ gap: 8 }}>
          <AskRow><AskButton flex={1} label={t.no} onPress={() => reply({ worth: false })} /><AskButton flex={1} label={t.yes} onPress={() => reply({ worth: true })} /></AskRow>
          <Later label={t.later} onPress={() => reply('later')} />
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          {q.again ? <AskRow><AskButton flex={1} label={t.again(q.again)} main onPress={() => reply({ people: q.again! })} /></AskRow> : null}
          <AskRow>
            {[1, 2, 3].filter((n) => n !== q.again).map((n) => <AskButton flex={1} key={n} label={n === 1 ? t.mine : t.ofUs(n)} onPress={() => reply({ people: n })} />)}
          </AskRow>
          <Later label={t.later} onPress={() => reply('later')} />
        </View>
      )}
    </AskCard>
  );
}

const Later = ({ label, onPress }: { label: string; onPress: () => void }) => <AskRow><AskButton flex={1} label={label} onPress={onPress} /></AskRow>;

/** The question and its answer around one drawing, which stays in place and moves when only their part counts. */
function Splits({ spend, usual, now }: { spend: Spend; usual: number; now: Date }) {
  const { spends, categories, profile: { lang } } = useStore();
  const still = useReducedMotion();
  const [width, setWidth] = useState(0);
  const copy = knowCopy[lang].ask;
  const own = categories.find((k) => k.id === spend.categoryId);
  if (!own) return null;
  const w = categoryWords(lang, own);
  const b = categoryState(own, spends, now);
  const people = spend.shared?.people;
  const title = !people ? questionLine({ id: '', key: 'splits', subject: own.id }, lang, categories).title : people === 1 ? copy.allYours : copy.yourPart(spend.amount);
  const body = !people ? copy.usual(usual) : people === 1 ? copy.allYoursBody(w) : b.left < 0 ? copy.over(w, -b.left) : copy.leaves(w, b.left);
  const parts = [
    { v: b.spent - spend.amount, colour: 'quiet' as const, text: copy.before },
    { v: spend.amount, colour: 'ink' as const, text: copy.order },
    { v: b.left, colour: 'ring' as const, text: copy.left },
  ].filter((p) => p.v > 0);
  const bars = barsPerPart(parts);
  const marks = parts.map((p, i) => ({ text: p.text, bar: bars.slice(0, i).reduce((n, x) => n + x, 0), end: p.text === copy.left }));
  return (
    <>
      <Rise key={title} still={still}><AskTitle>{title}</AskTitle></Rise>
      <View accessible accessibilityLabel={parts.map((p) => `${p.text} ${rupees(p.v)}`).join(', ')} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width ? <Strip mode={{ m: 'split', parts }} width={width} marks={marks} still={still} light /> : null}
      </View>
      <Rise key={body} still={still}><T color={c.sub}>{body}</T></Rise>
    </>
  );
}
