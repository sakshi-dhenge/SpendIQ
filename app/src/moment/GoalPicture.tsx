import { Image, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { Icon } from '../ui/Icon.tsx';
import { night } from '../ui/tokens.ts';

const BANNER = 104;
const PALM = 'M21 24q-9-5-14 2 8-2 14-2Zm0 0q8-6 14 0-7-1-14 0Zm0 0q-6 2-7 9 5-5 7-9Zm0 0q6 2 7 8-5-3-7-8Z';

/** What they are saving for, as a picture. The sample goal has a drawing, a real one can have the person's own photo. */
export function GoalPicture({ picture, size = 44 }: { picture?: string; size?: number }) {
  if (picture === 'sample:beach')
    return (
      <Svg width={size} height={size} viewBox="0 0 60 60">
        <Defs><ClipPath id="round"><Circle cx={30} cy={30} r={30} /></ClipPath></Defs>
        <G clipPath="url(#round)">
          <Rect width={60} height={60} fill="#f7c98b" />
          <Circle cx={41} cy={20} r={8} fill="#fff3da" />
          <Rect y={28} width={60} height={16} fill="#2f8f9d" />
          <Path d="M0 33q8-3 15 0t15 0 15 0 15 0v12H0Z" fill="#57b3b8" />
          <Path d="M0 44q30-7 60 0v16H0Z" fill="#ecd3a1" />
          <Path d="M16 46q1-15 5-22" stroke="#6b4a2b" strokeWidth={2.4} fill="none" />
          <Path d={PALM} fill="#2f6b43" />
        </G>
      </Svg>
    );
  if (picture) return <Image source={{ uri: picture }} style={{ width: size, height: size, borderRadius: size / 2 }} />;
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: night.button, alignItems: 'center', justifyContent: 'center' }}><Icon name="target" size={20} color={night.saved} /></View>;
}

/** The same picture across the top of a card. Without one there is nothing to show this large. */
export function GoalBanner({ picture }: { picture?: string }) {
  if (picture === 'sample:beach')
    return (
      <Svg width="100%" height={BANNER} viewBox="0 0 304 92" preserveAspectRatio="xMidYMid slice">
        <Rect width={304} height={92} fill="#f7c98b" />
        <Circle cx={226} cy={34} r={15} fill="#fff3da" />
        <Rect y={48} width={304} height={30} fill="#2f8f9d" />
        <Path d="M0 59q19-5 38 0t38 0 38 0 38 0 38 0 38 0 38 0 38 0v22H0Z" fill="#57b3b8" />
        <Path d="M0 76q150-13 304 0v16H0Z" fill="#ecd3a1" />
        <G transform="translate(26 -4) scale(1.75)">
          <Path d="M16 46q1-15 5-22" stroke="#6b4a2b" strokeWidth={2.4} fill="none" />
          <Path d={PALM} fill="#2f6b43" />
        </G>
      </Svg>
    );
  return picture ? <Image source={{ uri: picture }} resizeMode="cover" style={{ width: '100%', height: BANNER }} /> : null;
}
