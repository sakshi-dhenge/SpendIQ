import { Platform } from 'react-native';
import { usePanGesture, type PanGestureConfig } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/** A vertical move belongs to the page. Only new days cross from the UI thread into React. */
export function useDayDrag(width: number, span: number, first: number, read: (day: number, previous: number) => void, end?: () => void) {
  const last = useSharedValue(-1);
  const move = (event: { x: number }) => {
    'worklet';
    const day = Math.min(span, Math.max(first, Math.round(event.x * span / width)));
    if (last.value !== day) {
      scheduleOnRN(read, day, last.value);
      last.value = day;
    }
  };
  const config: PanGestureConfig & { touchAction?: 'pan-y' } = {
    // Gesture Handler 3.3 resets the detector's web touchAction when the pan config changes.
    touchAction: Platform.OS === 'web' ? 'pan-y' : undefined,
    enabled: width > 0 && span >= first,
    activeOffsetX: [-8, 8],
    failOffsetY: [-8, 8],
    onActivate: move,
    onUpdate: move,
    onDeactivate: () => {
      'worklet';
      last.value = -1;
      if (end) scheduleOnRN(end);
    },
  };
  return usePanGesture(config);
}
