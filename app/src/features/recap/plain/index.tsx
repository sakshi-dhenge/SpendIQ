import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { GoalPage } from '../../../brain/recap/index.ts';
import { aloud, told } from '../../../i18n/recap/plain.ts';
import { Button, T } from '../../../ui/kit.tsx';
import { c } from '../../../ui/tokens.ts';
import type { Look, PageProps } from '../look.ts';

function Plain({ page, recap, children }: Pick<PageProps, 'page' | 'recap'> & { children?: ReactNode }) {
  const { title, lines } = told(page, recap);
  return (
    <View style={{ flex: 1, paddingHorizontal: 24, paddingVertical: 24, gap: 12 }}>
      <T size="title" w="m" accessibilityRole="header">{title}</T>
      {lines.map((x) => <T key={x} size="big">{x}</T>)}
      <View style={{ flex: 1 }} />
      {children}
    </View>
  );
}
const Tells = ({ page, recap }: Pick<PageProps, 'page' | 'recap'>) => <Plain page={page} recap={recap} />;

const BAR = 16;
function Bar({ was, now, here, still }: Pick<GoalPage, 'was' | 'now'> & Pick<PageProps, 'here' | 'still'>) {
  const p = useSharedValue(was);
  useEffect(() => { p.value = still ? now : here ? withTiming(now, { duration: 1400 }) : was; }, [was, now, here, still]);
  const full = useAnimatedStyle(() => ({ transform: [{ scaleX: p.value }] }));
  return <View style={{ height: BAR, borderRadius: BAR / 2, backgroundColor: c.track, overflow: 'hidden' }}><Animated.View style={[{ flex: 1, backgroundColor: c.saved, transformOrigin: [0, 0, 0] }, full]} /></View>;
}
const Goal = ({ page, recap, here, still }: PageProps<'goal'>) => <Plain page={page} recap={recap}><Bar was={page.was} now={page.now} here={here} still={still} /></Plain>;
const Badge = ({ page, recap, acts }: PageProps<'badge'>) => <Plain page={page} recap={recap}>{acts.plan ? <Button {...acts.plan} /> : null}{acts.ways ? <Button kind="soft" {...acts.ways} /> : null}</Plain>;

/** Every fact in plain type, to see that it all works before it is drawn. */
export const plain: Look = {
  id: 'plain',
  drawn: false,
  // The app's own colours change, so they are read while drawing.
  get colours() { return { page: c.page, ink: c.ink, track: c.track, dark: parseInt(c.page.slice(1), 16) < 0x808080 }; },
  pages: { feature: Tells, headline: Tells, danger: Tells, loyal: Tells, leak: Tells, veto: Tells, goal: Goal, badge: Badge },
  say: { feature: aloud, headline: aloud, danger: aloud, loyal: aloud, leak: aloud, veto: aloud, goal: aloud, badge: aloud },
};
