import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Icon } from '../ui/Icon.tsx';
import { T, Tap } from '../ui/kit.tsx';
import { night, radius, RING } from '../ui/tokens.ts';

export type Place = { id: string; picture: ReactNode; name: string; says: string; colour: string };

/** Where skipped money can go. It is always in one of them, so leaving without choosing is fine. */
export function Places({ places, at, onPick, label }: { places: Place[]; at: string; onPick: (id: string) => void; label: string }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ gap: 8 }}>
      {places.map((p) => {
        const on = p.id === at;
        return (
          <Tap key={p.id} accessibilityRole="radio" aria-checked={on} accessibilityLabel={`${p.name}. ${p.says}`} onPress={() => { if (!on) onPick(p.id); }} style={{ minHeight: 64, borderRadius: radius.inner, paddingVertical: 12, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: on ? night.button : 'transparent', borderWidth: 1, borderColor: on ? night.button : night.line }}>
            {p.picture}
            <View style={{ flex: 1 }}>
              <T w="m" color={night.ink}>{p.name}</T>
              <T size="small" color={night.sub}>{p.says}</T>
            </View>
            <View style={{ width: 24, height: 24, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? p.colour : 'transparent', borderWidth: on ? 0 : RING, borderColor: night.ring }}>
              {on ? <Icon name="check" size={14} color={night.onInk} /> : null}
            </View>
          </Tap>
        );
      })}
    </View>
  );
}
