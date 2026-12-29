import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import type { Goal, Lang } from '../../core/types.ts';
import type { GoalState } from '../../core/goal.ts';
import { MOST_GOALS } from '../../core/money.ts';
import { goalCopy } from '../../i18n/goal.ts';
import { goalPageCopy } from '../../i18n/goalPage.ts';
import { GoalPicture } from '../../moment/GoalPicture.tsx';
import { goalIcon } from '../../ui/goalIcon.ts';
import { Icon } from '../../ui/Icon.tsx';
import { Badge, feedback, T, Tap } from '../../ui/kit.tsx';
import { c, EDGE, PAD, radius, RING, tall } from '../../ui/tokens.ts';

const GAP = 8;
const THIN = 4;
/** With more than fit, the last one on show is cut, so the row says that it slides. */
const PEEK = 24;

const Picture = ({ goal }: { goal: Goal }) => (goal.picture ? <GoalPicture picture={goal.picture} size={tall.picture} /> : <Badge icon={goalIcon(goal.name)} />);

/** Every goal at a glance: what it is for, what is still missing, and how full it is. The one with the ring and the tick is the one the page is about. */
export function GoalCards({ goals, on, lang, onPick, onAdd }: { goals: { id: string; goal: Goal; g: GoalState }[]; on: string; lang: Lang; onPick: (id: string) => void; onAdd: () => void }) {
  const say = goalPageCopy[lang];
  const [room, setRoom] = useState(0);
  const count = goals.length + (goals.length < MOST_GOALS ? 1 : 0);
  const width = Math.floor(count > 2 ? (room - GAP * 2 - PEEK) / 2 : (room - GAP) / 2);
  const box = { width, minHeight: 124, borderRadius: radius.card, padding: 12, gap: 8, borderWidth: RING } as const;
  return (
    <View onLayout={(e) => setRoom(Math.round(e.nativeEvent.layout.width))} style={{ minHeight: 124 }}>
      {room ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -EDGE }} contentContainerStyle={{ paddingHorizontal: EDGE, gap: GAP }}>
          {goals.map(({ id, goal, g }) => {
            const mine = id === on;
            const state = !g.left ? say.full : goal.paused ? goalCopy[lang].page.paused : say.left(g.left);
            return (
              <Tap key={id} accessibilityRole="radio" accessibilityState={{ selected: mine, checked: mine }} accessibilityLabel={`${goal.name}, ${state}`} onPress={() => { if (!mine) { feedback('tick'); onPick(id); } }}
                style={[box, { backgroundColor: mine ? c.page : c.panel, borderColor: mine ? c.ink : 'transparent', justifyContent: 'space-between' }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Picture goal={goal} />
                  {mine ? <Icon name="check" size={20} /> : null}
                </View>
                <View>
                  {/* In a list, so that its last two words may part: tied together they don't fit on a narrow phone. */}
                  <T w="m">{[goal.name]}</T>
                  <T size="small" color={c.sub} numberOfLines={1}>{state}</T>
                  <View style={{ height: THIN, borderRadius: THIN / 2, backgroundColor: c.track, overflow: 'hidden', marginTop: 8 }}>
                    <View style={{ height: THIN, borderRadius: THIN / 2, width: `${Math.min(100, Math.max(g.saved ? 4 : 0, g.fraction * 100))}%`, backgroundColor: c.saved }} />
                  </View>
                </View>
              </Tap>
            );
          })}
          {goals.length < MOST_GOALS ? (
            <Tap onPress={onAdd} style={[box, { backgroundColor: c.soft, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center', paddingHorizontal: PAD }]}>
              <Icon name="add" size={24} color={c.sub} />
              <T size="small" w="m" color={c.onSky} style={{ textAlign: 'center' }}>{say.add}</T>
            </Tap>
          ) : null}
        </ScrollView>
      ) : null}
    </View>
  );
}
