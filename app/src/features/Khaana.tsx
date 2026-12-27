import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

/** The pretend food app's menu. Every name and price here is invented. */
export const MENU = [
  { id: 'biryani', from: 'Biryani House', price: 500, mins: 32, stars: '4.6', food: '#e2a03f', dots: '#7b2f14', leaf: '#4d8a4a' },
  { id: 'bowl', from: 'Bowl Story', price: 320, mins: 27, stars: '4.3', food: '#e8773c', dots: '#fff3e2', leaf: '#5d9a52' },
  { id: 'dosa', from: 'Udupi Corner', price: 180, mins: 22, stars: '4.5', food: '#d9a150', dots: '#f3e6cf', leaf: '#6aa35a' },
  { id: 'brownie', from: 'Night Bakery', price: 240, mins: 18, stars: '4.4', food: '#5a3325', dots: '#c98b5c', leaf: '#e9d3bd' },
] as const;
export type Dish = (typeof MENU)[number];

/** Its colours, kept apart from ours so it never looks like a SpendIQ screen. */
export const khaana = { red: '#b3261e', ink: '#1d1513', sub: '#6d625c', soft: '#f6f1ed', warm: '#fff1e3', line: '#eee4dd', green: '#1f7a4a' } as const;

export const Plate = ({ m, size }: { m: Dish; size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 100 100">
    <Ellipse cx={50} cy={56} rx={44} ry={40} fill="rgba(80,40,10,.10)" />
    <Circle cx={50} cy={50} r={42} fill="#fff" />
    <Circle cx={50} cy={50} r={34} fill="#f4efe9" />
    <Circle cx={50} cy={50} r={29} fill={m.food} />
    {[[40, 42, 5], [58, 38, 4], [62, 54, 5.5], [46, 60, 4.5], [36, 54, 3], [52, 48, 3.4]].map(([x, y, r]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={r} fill={m.dots} opacity={0.85} />)}
    <Path d="M52 30c7 0 11 4 12 10-7 0-11-4-12-10Z" fill={m.leaf} />
    <Path d="M38 66c5-3 10-2 13 2-5 3-10 2-13-2Z" fill={m.leaf} />
  </Svg>
);
