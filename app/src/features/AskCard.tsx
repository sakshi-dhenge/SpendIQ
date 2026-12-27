import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Card, T, Tap } from '../ui/kit.tsx';
import { c, radius } from '../ui/tokens.ts';
import { useSky } from './sky.ts';

/** A card inside the app that asks something or answers. Black is kept for when we speak over another app. */
export const AskCard = ({ children }: { children: ReactNode }) => {
  const { soft } = useSky();
  return <Card style={{ padding: 18, borderRadius: 28, backgroundColor: soft }}><View accessibilityLiveRegion="polite" style={{ gap: 14 }}>{children}</View></Card>;
};
export const AskTitle = ({ children }: { children: string }) => <T w="s" style={{ fontSize: 21, lineHeight: 27, letterSpacing: -0.45 }}>{children}</T>;
export const AskRow = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: 'row', gap: 8 }}>{children}</View>;

export function AskButton({ label, onPress, main, flex }: { label: string; onPress: () => void; /** The one that does it. */ main?: boolean; flex?: number }) {
  const { tint } = useSky();
  return (
    <Tap onPress={onPress} style={{ flex, minHeight: 48, borderRadius: radius.button, backgroundColor: main ? tint : c.page, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 }}>
      <T w="s" style={{ textAlign: 'center' }}>{label}</T>
    </Tap>
  );
}
