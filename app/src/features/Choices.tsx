import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { NO_BUDGET } from '../core/merchants.ts';
import type { Category, CategoryIcon, Lang } from '../core/types.ts';
import { whereCopy } from '../i18n/where.ts';
import { categoryWords } from '../i18n/words.ts';
import { Badge, CategoryBadge, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { c, radius } from '../ui/tokens.ts';

const HIGH = 76;
const INSET = 4;

/** Every budget, then everything that has none. */
export const budgetOptions = (categories: Category[], lang: Lang): Option[] => [...categories.map((k) => ({ id: k.id, name: categoryWords(lang, k).name, icon: k.icon })), { id: NO_BUDGET, name: whereCopy[lang].sheet.other, icon: 'other' }];

export type Option = { id: string; name: string; icon: CategoryIcon };
/** Where a payment belongs, as one line of pictures, drawn like `Segments`: the white thumb slides to the one that is chosen. Five fit in the line. With more budgets the next one shows its edge, so it is clear the line moves. */
export function Choices({ options, value, label, onPick }: { options: Option[]; value?: string; label: string; onPick: (id: string) => void }) {
  const still = useReducedMotion();
  const [room, setRoom] = useState(0);
  const each = room / (options.length > 5 ? 4.6 : options.length);
  const found = options.findIndex((o) => o.id === value);
  const at = Math.max(0, found);
  const x = useSharedValue(at);
  useEffect(() => { x.value = still ? at : withSpring(at, { damping: 21, stiffness: 270, mass: 0.8 }); }, [at, still, x]);
  const mark = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * each }] }), [each]);
  return (
    <View style={{ borderRadius: radius.inner + INSET, backgroundColor: c.soft, padding: INSET }}>
    <View onLayout={(e) => setRoom(e.nativeEvent.layout.width)} style={{ height: HIGH, borderRadius: radius.inner, overflow: 'hidden' }}>
      {room ? (
        <ScrollView horizontal scrollEnabled={options.length > 5} showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup" accessibilityLabel={label}>
          {found < 0 ? null : <Animated.View style={[{ position: 'absolute', left: 0, top: 0, bottom: 0, width: each, borderRadius: radius.inner, backgroundColor: c.page }, mark]} />}
          {options.map((o) => {
            const on = o.id === value;
            return (
              <Tap key={o.id} accessibilityRole="radio" accessibilityState={{ selected: on, checked: on }} onPress={() => onPick(o.id)} style={{ width: each, height: HIGH, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                {o.icon === 'other' ? <Badge icon="more" /> : <CategoryBadge icon={o.icon} />}
                <T size="tiny" numberOfLines={1} w={on ? 's' : 'm'} color={on ? c.ink : c.sub} style={{ maxWidth: each - 4 }}>{o.name}</T>
              </Tap>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
    </View>
  );
}
