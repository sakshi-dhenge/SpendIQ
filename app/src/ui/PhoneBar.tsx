import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { clockDigits } from '../core/format.ts';
import { T } from './kit.tsx';

/** The height of a phone's own bar, with the camera in the middle of it. Only drawn where there is no real one: in a browser. */
export const PHONE_BAR = 48;
export const hidden = { accessible: false, importantForAccessibility: 'no-hide-descendants', 'aria-hidden': true } as const;

/** The time on the left, signal, Wi-Fi and battery on the right, and what stands around the camera between them. */
export function PhoneBar({ at, ink, bare, children }: { at: Date; ink: string; /** On a real phone, which has its own time and battery. */ bare?: boolean; children?: ReactNode }) {
  return (
    <View pointerEvents="box-none" style={{ height: PHONE_BAR, justifyContent: 'center' }}>
      {bare ? null : (
        <View {...hidden} pointerEvents="none" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 26 }}>
          <T w="s" color={ink} style={{ fontSize: 14, lineHeight: 20 }}>{clockDigits(at)}</T>
          <Svg width={62} height={14} viewBox="0 0 62 14">
            <Path d="M0 9.5h2.6V13H0zM4.2 7h2.6v6H4.2zM8.4 4.2H11V13H8.4zM12.6 1.4h2.6V13h-2.6z" fill={ink} />
            <Path d="M27 12.9l2.3-2.8a3.7 3.7 0 0 0-4.6 0zM22.5 7.5l1.5 1.8a4.8 4.8 0 0 1 6 0l1.5-1.8a7.2 7.2 0 0 0-9 0zM20.2 4.7l1.5 1.8a8.4 8.4 0 0 1 10.6 0l1.5-1.8a10.8 10.8 0 0 0-13.6 0z" fill={ink} />
            <Rect x={38.6} y={1.6} width={20} height={11} rx={3.4} fill="none" stroke={ink} strokeOpacity={0.5} strokeWidth={1.2} />
            <Rect x={40.4} y={3.4} width={11.8} height={7.4} rx={1.8} fill={ink} />
            <Path d="M60 5.2v3.8c.9-.3 1.4-1 1.4-1.9S60.900 5.500 60 5.200z" fill={ink} fillOpacity={0.5} />
          </Svg>
        </View>
      )}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>{children}</View>
    </View>
  );
}
