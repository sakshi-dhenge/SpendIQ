import type { ReactNode } from 'react';
import { View } from 'react-native';
import { T } from '../ui/kit.tsx';
import { night } from '../ui/tokens.ts';

/** A black card, where the coach asks or answers. */
export const DarkCard = ({ children }: { children: ReactNode }) => <View accessibilityLiveRegion="polite" style={{ backgroundColor: night.bg, borderRadius: 28, padding: 20, gap: 14 }}>{children}</View>;
export const DarkTitle = ({ children }: { children: string }) => <T w="s" color={night.ink} style={{ fontSize: 24, lineHeight: 30, letterSpacing: -0.6 }}>{children}</T>;
export const DarkRow = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: 'row', gap: 8 }}>{children}</View>;
