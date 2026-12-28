import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Card, T } from '../ui/kit.tsx';

/** A card inside the app that asks something or answers. Black is kept for when we speak over another app. */
export const AskCard = ({ children }: { children: ReactNode }) => <Card><View accessibilityLiveRegion="polite" style={{ gap: 12 }}>{children}</View></Card>;
export const AskTitle = ({ children }: { children: string }) => <T size="big" w="s">{children}</T>;
