import { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { exactly, longDate } from '../../core/format.ts';
import type { Drawn } from '../../core/screen.ts';
import type { Lang } from '../../core/types.ts';
import { knowCopy } from '../../i18n/know.ts';
import { splitCopy } from '../../i18n/split.ts';
import { whereCopy } from '../../i18n/where.ts';
import { categoryWords } from '../../i18n/words.ts';
import { useStore } from '../../state/store.ts';
import { Button, Hair, Panel, T, useReducedMotion, Wide } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { Stepper } from '../../ui/Stepper.tsx';
import { c, radius, tall } from '../../ui/tokens.ts';
import { THICK } from '../../ui/Parts.tsx';
import { doTap } from './tap.ts';

const MOST = 12;
type Sum = Extract<Drawn, { as: 'sum' }>;
export type SplitDrawn = Sum & { split: NonNullable<Sum['split']> };
const MOVES = LinearTransition.springify().damping(20).stiffness(220);

/** One bill between friends, as equal pieces: theirs first, then what comes back. The number of people can be put right here. */
export function SplitCard({ drawn, still, lang, onChange }: { drawn: SplitDrawn; still: boolean; lang: Lang; /** With another number of people, and her sentence for it. */ onChange: (drawn: SplitDrawn, say: string) => void }) {
  const { split } = drawn;
  /** The one payment it is about, whose budget can get the rest back. */
  const id = drawn.ids.length === 1 ? drawn.ids[0] : undefined;
  const say = splitCopy[lang];
  const sheet = whereCopy[lang].sheet;
  const quiet = useReducedMotion() || still;
  const [picked, setPicked] = useState<number>();
  const paid = useStore((s) => s.spends.find((x) => x.id === id));
  const budget = useStore((s) => s.categories.find((k) => k.id === paid?.categoryId));
  const { share } = useStore.getState();
  const { total, what } = split;
  const on = split.on && longDate(new Date(split.on), lang);
  const people = picked ?? split.people;
  /** Their budget counts just the share that this card shows. */
  const counted = paid?.shared?.people === people;
  const eachOf = (n: number) => Math.round((100 * total) / n) / 100;
  const each = eachOf(people);
  const set = (n: number) => {
    setPicked(n);
    if (counted && id) share(id, n);
    const swap = (x: string) => x.replace(/\d+$/, String(n));
    onChange({ ...drawn, value: eachOf(n), sum: swap(drawn.sum), working: swap(drawn.working), split: { ...split, people: n } }, say.says(eachOf(n), total, n, what, on || undefined));
  };
  return (
    <Wide style={{ gap: 12 }}>
      <Panel style={{ paddingTop: 16 }}>
        <View style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
            <T size="title" w="s">{exactly(each)}</T>
            <T color={c.sub} style={{ paddingBottom: 4 }}>{say.each}</T>
          </View>
          <T size="small" color={c.sub}>{say.of(total, what, on)}</T>
        </View>
        <View accessible={false} style={{ flexDirection: 'row', gap: 2, height: THICK, marginTop: 16, borderRadius: radius.mark / 2, overflow: 'hidden' }}>
          {Array.from({ length: people }, (_, i) => (
            <Animated.View key={i} layout={quiet ? undefined : MOVES} entering={quiet ? undefined : FadeIn.duration(180)} exiting={quiet ? undefined : FadeOut.duration(120)} style={{ flex: 1, backgroundColor: i ? c.saved : c.ink }} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 8, marginBottom: 12 }}>
          <T size="small" w="s">{say.yours}</T>
          <T size="small" w="s" color={c.saved}>{say.others(people - 1, total - each)}</T>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: tall.row }}>
          <Hair />
          <T w="m" style={{ flexShrink: 1 }}>{sheet.split}</T>
          <Stepper less={{ label: sheet.less, off: people <= 2, onPress: () => set(people - 1) }} more={{ label: sheet.more, off: people >= MOST, onPress: () => set(people + 1) }}>
            <T w="s">{knowCopy[lang].people(people)}</T>
          </Stepper>
        </View>
        {id && paid && budget ? (
          <Row title={say.count} note={(counted ? say.counted : say.back)(Math.round(total - each), categoryWords(lang, budget))} on={counted} onPress={() => share(id, counted ? undefined : people)} />
        ) : null}
      </Panel>
      <Button icon="send" label={say.send} onPress={() => doTap({ do: 'share', text: say.text(each, what, on) })} />
    </Wide>
  );
}
