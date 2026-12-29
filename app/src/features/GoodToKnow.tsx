import { router, type Href } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { foundCopy } from '../i18n/found.ts';
import { reactToFound, useFound } from '../state/found.ts';
import { andBack, justDid } from '../state/justDid.ts';
import { VisibleFinding } from './DailyFinding.tsx';
import { monthName } from '../core/format.ts';
import { skipsIn, sumOf } from '../core/skips.ts';
import { wayFact } from '../brain/found/day.ts';
import { goalKnown, IN_WAYS, seenKey, type Known } from '../brain/know.ts';
import { waysTotal, type Way } from '../brain/ways.ts';
import { wayWords, waysCopy } from '../i18n/ways.ts';
import { aboutCopy } from '../i18n/about.ts';
import { homeCopy } from '../i18n/home.ts';
import { skipAmount, skipsCopy } from '../i18n/skips.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { openNudge } from '../nudges/opened.ts';
import { useDid, world } from '../state/did.ts';
import { useRepeatChoices } from '../state/repeats.ts';
import { useStore } from '../state/store.ts';
import { Amount, COLUMN, Hair, Panel, T, Tap } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { c, tall } from '../ui/tokens.ts';
import { Turn, Unfold } from '../ui/Unfold.tsx';
import { useWhenSeen } from '../ui/useWhenSeen.ts';

/** Something he noticed opens the chat with it, so that the next word can be "why?". */
const explain = (k: Known) => { const about = `costs-${k.id}-home`; openNudge({ about, title: k.title, body: k.note, route: `/ask?begin=${encodeURIComponent(about)}` }); };

/** What Home tells and never asks: what could be kept each month, the latest thing, then the goal. Anything between them opens in place. */
export function GoodToKnow({ known: all, ways, now, top, scroll }: { scroll: SharedValue<number>; known: Known[]; ways: Way[]; now: Date; /** A row before all others, on the few days it is news. */ top?: ReactNode }) {
  const s = useWhenSeen(useStore());
  const { lang } = useCopy();
  const say = homeCopy[lang];
  const save = waysCopy[lang];
  const choices = useRepeatChoices((x) => x.choices);
  const [open, setOpen] = useState(false);
  const known = ways.length ? all.filter((x) => x.daily || !x.insight || !IN_WAYS.includes(x.insight)) : all;
  const goal = goalKnown({ ...s, choices, payday: world().payday }, now);
  const [first, ...rest] = known;
  const skips = sumOf(skipsIn(s.skips, now));
  const daily = !!first?.daily;
  /** Only a pattern has no other place where it can be silenced. */
  const pattern = daily && first.insight === 'found';
  // A way that leads today isn't named again by the row that counts them all.
  const others = ways.filter((w) => !daily || wayFact(w.id) !== first.id);
  const copy = foundCopy[lang];
  const dismiss = () => {
    setOpen(false);
    justDid(copy.quiet, andBack(useFound, () => reactToFound(first.id, 'mute')));
  };
  // The day it was first here, so it can make room for newer ones.
  useEffect(() => { if (!daily && first?.insight && !useDid.getState().said[seenKey(first.id, now)]) useDid.getState().say(seenKey(first.id, now)); }, [first?.id]);
  /** What is always in view is one line, and what they asked to see has its second one. */
  const line = (k: Known, top?: boolean, full?: boolean) => (
    <Row key={k.id} first={top} title={k.title} note={full ? k.note : undefined} label={[k.title, k.note].filter(Boolean).join('. ')} onPress={k.insight ? () => explain(k) : k.go ? () => { if (k.daily) reactToFound(k.id, 'useful'); router.navigate(k.go as Href); } : undefined}
      right={k.amount === undefined ? undefined : <Amount value={k.amount} w="s" />} arrow={k.go || k.insight ? 'go' : 'room'} />
  );
  const more = rest.length + (skips.count ? 1 : 0) + (goal ? 1 : 0);
  return (
    <Panel>
      {daily ? <>
        <VisibleFinding id={first.id} scroll={scroll}>{line(first, true)}</VisibleFinding>
        {pattern ? <Unfold open={open}><Tap onPress={dismiss} hitSlop={4} style={{ minHeight: tall.small, justifyContent: 'center', alignSelf: 'flex-end' }}><T size="small" color={c.sub}>{copy.dismiss}</T></Tap></Unfold> : null}
        {top ? <Hair /> : null}
      </> : null}
      {top}
      {/* A renewal that can't wait is among the things to do already, so a habit is named here. */}
      {others.length ? <Row first={!daily && !top} title={save.home(waysTotal(ways))} label={`${save.home(waysTotal(ways))}. ${save.homeNote(wayWords(others.find((w) => !w.charge) ?? others[0], lang).title, ways.length - 1)}`} onPress={() => router.push('/ways')} /> : null}
      {first && !daily ? line(first, !top && !ways.length) : null}
      {goal ? null : <Row first={!first && !top && !ways.length} title={aboutCopy[lang].ask.goal.title} onPress={() => router.navigate('/goal')} />}
      {more ? <Unfold open={open}><View>
        {rest.map((k) => line(k, false, true))}
        {skips.count ? <Row title={skipsCopy[lang].inMonth(skips.count, monthName(now, lang))} right={skips.amount ? <T w="s" style={COLUMN}>{skipAmount(lang, skips)}</T> : null} onPress={() => router.push('/skips')} /> : null}
        {goal ? line(goal, false, true) : null}
      </View></Unfold> : null}
      {more || pattern ? (
        <Tap onPress={() => setOpen(!open)} accessibilityState={{ expanded: open }} aria-expanded={open} style={{ minHeight: tall.small, paddingBottom: 4, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <T size="small" w="m" color={c.sub}>{open ? say.less : more ? say.more(more) : copy.options}</T><Turn open={open} />
        </Tap>
      ) : null}
    </Panel>
  );
}
