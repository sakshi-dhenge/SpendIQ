import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { goalKnown, seenKey, type Known } from '../brain/know.ts';
import { aboutCopy } from '../i18n/about.ts';
import { homeCopy } from '../i18n/home.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useDid } from '../state/did.ts';
import { useStore } from '../state/store.ts';
import { DayTile } from '../ui/DayTile.tsx';
import { Amount, Cap, Panel, T, Tap } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { c, tall } from '../ui/tokens.ts';
import { Turn, Unfold } from '../ui/Unfold.tsx';
import { useWhenSeen } from '../ui/useWhenSeen.ts';
import { INSIGHT_ICON } from './insightIcon.ts';

/** What Home tells and never asks: the latest thing, then the goal. Anything between them opens in place. */
export function GoodToKnow({ known, now }: { known: Known[]; now: Date }) {
  const s = useWhenSeen(useStore());
  const { lang } = useCopy();
  const say = homeCopy[lang];
  const [open, setOpen] = useState(false);
  const goal = goalKnown(s, now);
  const [first, ...rest] = known;
  // The day it was first here, so it can make room for newer ones.
  useEffect(() => { if (first?.insight && !useDid.getState().said[seenKey(first.id, now)]) useDid.getState().say(seenKey(first.id, now)); }, [first?.id]);
  const line = (k: Known, top?: boolean) => (
    <Row key={k.id} first={top} icon={k.on ? <DayTile on={k.on} soon={k.soon} /> : INSIGHT_ICON[k.insight!]} title={k.title} note={k.note} onPress={k.go ? () => router.navigate(k.go as Href) : undefined}
      right={k.amount === undefined ? undefined : <Amount value={k.amount} w="s" />} arrow={k.go ? 'go' : 'room'} />
  );
  return (
    <Panel>
      <Cap right={rest.length ? (
        <Tap onPress={() => setOpen(!open)} hitSlop={12} accessibilityState={{ expanded: open }} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <T size="small" w="m" color={c.sub}>{open ? say.less : say.more(rest.length)}</T><Turn open={open} />
        </Tap>
      ) : undefined}>{say.know}</Cap>
      {first ? line(first, true) : null}
      {rest.length ? <Unfold open={open}><View>{rest.map((k) => line(k))}</View></Unfold> : null}
      {goal ? line(goal, !first) : <Row first={!first} icon="target" title={aboutCopy[lang].ask.goal.title} onPress={() => router.navigate('/goal')} />}
    </Panel>
  );
}
