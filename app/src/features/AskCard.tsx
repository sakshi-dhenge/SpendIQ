import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Card, T, Tap } from '../ui/kit.tsx';
import { c, radius } from '../ui/tokens.ts';

/** A card inside the app that asks something or answers. Black is kept for when we speak over another app. */
export const AskCard = ({ children }: { children: ReactNode }) => <Card style={{ padding: 18 }}><View accessibilityLiveRegion="polite" style={{ gap: 14 }}>{children}</View></Card>;
export const AskTitle = ({ children }: { children: string }) => <T w="s" style={{ fontSize: 23, lineHeight: 29, letterSpacing: -0.5 }}>{children}</T>;
export const AskRow = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: 'row', gap: 8 }}>{children}</View>;

export function AskButton({ label, onPress, main, flex }: { label: string; onPress: () => void; /** The one that does it. */ main?: boolean; flex?: number }) {
  return (
    <Tap onPress={onPress} style={{ flex, minHeight: 48, borderRadius: radius.button, backgroundColor: main ? c.ink : c.page, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 }}>
      <T w="s" color={main ? '#fff' : c.ink} style={{ textAlign: 'center' }}>{label}</T>
    </Tap>
  );
}
