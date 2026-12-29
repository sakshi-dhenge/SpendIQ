import Svg, { G, Path, Rect } from 'react-native-svg';
import { logo } from './tokens.ts';

/** The app's icon, as in `assets/icon.svg`: a rupee sign whose top line is a budget, partly used. */
export const Logo = ({ size = 32 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
    <Rect width={100} height={100} rx={26} fill={logo.tile} />
    <G transform="translate(-1 -3) scale(1.02)" fill="none" strokeWidth={8.5} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M28.5 25H71.5" stroke={logo.track} /><Path d="M28.5 25H53" stroke={logo.budget} />
      <Path d="M28.5 41H71.5" stroke={logo.line} /><Path d="M48.5 41a10.25 10.25 0 0 1 0 20.5H33.5L56.5 79" stroke={logo.line} />
    </G>
  </Svg>
);
