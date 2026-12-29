import { useEffect, useRef, type ReactNode } from 'react';
import { Image, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { create } from 'zustand';
import type { PageProps } from '../look.ts';
import { PICTURES, type PictureName } from './pictures.ts';
import { ART, placed, type SceneName } from './scenes.ts';
import { GROUND } from './style.ts';

/** What one layer does by itself before it comes to rest. */
type Move = 'sway' | 'glow' | 'sun' | 'wave';
/** `from` is how far below its place a layer waits. The nearer it is, the further it comes. `right` and `down` move its place. */
type Layer = { name: PictureName; from?: number; move?: Move; right?: number; down?: number };
const SETTLE = { duration: 1300, easing: Easing.out(Easing.cubic) };
const LIFE = { duration: 5200, easing: Easing.linear };

const useFront = create<{ i: number }>(() => ({ i: 0 }));
/** Whole-screen pictures take a lot of memory, so only the page in front and the ones beside it hold theirs. */
function useNear(i: number, here: boolean) {
  const near = useFront((s) => Math.abs(s.i - i) < 2);
  useEffect(() => { if (here) useFront.setState({ i }); }, [here, i]);
  return here || near;
}

function moved(move: Move | undefined, t: number): { x: number; y: number; opacity: number } {
  'worklet';
  const left = (1 - t) ** 1.6;
  switch (move) {
    case 'sway': return { x: 7 * Math.cos(t * Math.PI * 5) * left, y: 0, opacity: 1 };
    case 'wave': { const d = Math.cos(t * Math.PI * 3) * left; return { x: -18 * d, y: -8 * d, opacity: 1 - 0.7 * (1 - Math.min(1, t * 3)) }; }
    case 'glow': return { x: 0, y: 0, opacity: 1 - 0.85 * left * (0.5 + 0.5 * Math.cos(t * Math.PI * 6)) };
    case 'sun': return { x: 0, y: 0, opacity: Math.min(1, t * 2.4) };
    default: return { x: 0, y: 0, opacity: 1 };
  }
}

function Piece({ layer: { name, from = 0, move, right = 0, down = 0 }, k, settled, life }: { layer: Layer; k: number; settled: SharedValue<number>; life: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const m = moved(move, life.value);
    return { opacity: m.opacity, transform: [{ translateX: m.x * k }, { translateY: ((1 - settled.value) * from + m.y) * k }] };
  }, [move, from, k]);
  const { source, x, y, width, height } = PICTURES[name];
  return (
    <Animated.View style={[{ position: 'absolute', left: (x + right) * k, top: (y + down) * k, width: width * k, height: height * k }, style]}>
      <Image source={source} fadeDuration={0} style={{ width: width * k, height: height * k }} />
    </Animated.View>
  );
}

function Art({ layers, k, top, width, here, still }: { layers: Layer[]; k: number; top: number } & Pick<PageProps, 'width' | 'here' | 'still'>) {
  const [settled, life] = [useSharedValue(still ? 1 : 0), useSharedValue(still ? 1 : 0)];
  const played = useRef(false);
  useEffect(() => {
    if (still) { settled.value = 1; life.value = 1; return; }
    if (!here || played.current) return;
    played.current = true;
    settled.value = withTiming(1, SETTLE);
    life.value = withTiming(1, LIFE);
  }, [here, still, settled, life]);
  return (
    <View style={{ position: 'absolute', left: (width - ART.width * k) / 2, top, width: ART.width * k, height: ART.height * k }}>
      {layers.map((x) => <Piece key={x.name} layer={x} k={k} settled={settled} life={life} />)}
    </View>
  );
}

const Shade = ({ id, colour, width, height, end, deep = 0.5 }: { id: string; colour: string; width: number; height: number; end: 'top' | 'bottom'; deep?: number }) => (
  <View style={{ position: 'absolute', left: 0, [end]: 0 }}>
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id={id} x1="0" y1={end === 'top' ? '0' : '1'} x2="0" y2={end === 'top' ? '1' : '0'}>
          <Stop offset="0" stopColor={colour} stopOpacity="0.92" />
          <Stop offset={deep} stopColor={colour} stopOpacity="0.62" />
          <Stop offset="1" stopColor={colour} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill={`url(#${id})`} />
    </Svg>
  </View>
);

/** How far down the boat comes, in its scene. */
const BOAT = 752;
export type With = { sunglasses?: boolean; /** How far the boat is pulled up, clear of the buttons. */ lift?: number; /** How far down the star hangs, on the screen. */ star?: number };
/** The point of the star, in its scene. */
const STAR = 317;
function layersOf(scene: SceneName, { sunglasses, lift = 0 }: With): Layer[] {
  switch (scene) {
    case 'city': return [{ name: 'city-back' }, { name: 'city-mid', from: 10 }, { name: 'city-near', from: 30 }];
    case 'blue': return [{ name: 'blue-back' }, { name: 'blue-mid', from: 10 }, { name: 'blue-near', from: 30 }];
    case 'home': return [{ name: 'night-back' }, { name: 'night-near', from: 26 }];
    case 'night': return [{ name: 'night-back' }, { name: 'night-step' }, { name: 'night-beam', move: 'glow' }, { name: 'night-scooter' }, { name: 'night-tail', move: 'glow' }, { name: 'night-near', from: 26 }];
    case 'shop': return [{ name: 'shop-back' }, ...(sunglasses ? [{ name: 'shop-light', move: 'sun' } as const, { name: 'shop-glasses' } as const] : [{ name: 'shop-bag' } as const])];
    case 'bay': return [{ name: 'bay-back' }, { name: 'bay-surf', move: 'wave' }, { name: 'bay-boat', from: 8, down: -44 - lift }, { name: 'bay-palm', from: 26 }];
  }
}

type Props = Pick<PageProps, 'recap' | 'width' | 'height' | 'top' | 'bottom' | 'here' | 'still'> & { page: PageProps['page']; scene: SceneName; shows?: With; /** Where the words end. */ end: number; /** Where the buttons begin. */ foot: number; children: ReactNode };
/** A picture over the whole screen, darker where the bars and the words are. */
export function Scene({ page, recap, scene, shows = {}, end, foot, width, height, top, bottom, here, still, children }: Props) {
  const near = useNear(recap.pages.findIndex((p) => p.is === page.is), here);
  const colour = GROUND[scene].page;
  const { k, top: at, sky, drop } = placed(scene, width, height);
  // The foot of the picture stays at the foot of the screen, unless the words need more sky.
  const from = at + Math.max(0, Math.min(drop, end + 10 - sky));
  const art = { k, top: from, width, here, still };
  const lift = Math.max(0, (from - foot) / k + BOAT);
  const dark = Math.max(top + 96, end + 72);
  return (
    <View style={{ width, height, overflow: 'hidden', backgroundColor: colour }}>
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={{ position: 'absolute', left: 0, top: 0, width, height }}>
        {near ? <Art layers={layersOf(scene, { ...shows, lift })} {...art} /> : null}
        <Shade id={`${page.is}-top`} colour={colour} width={width} height={dark} deep={Math.max(0.5, end / dark)} end="top" />
        {near && shows.star !== undefined ? <Art layers={[{ name: 'city-star', move: 'sway', right: 14, down: Math.max(0, (shows.star - from) / k - STAR) }]} {...art} /> : null}
        <Shade id={`${page.is}-end`} colour={colour} width={width} height={bottom + 48} end="bottom" />
      </View>
      {children}
    </View>
  );
}
