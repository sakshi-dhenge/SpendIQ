import Svg, { Path } from 'react-native-svg';

const box = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1-${r} ${r}h-${w - 2 * r}a${r} ${r} 0 0 1-${r}-${r}v-${h - 2 * r}a${r} ${r} 0 0 1 ${r}-${r}z`;
const dot = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0-${2 * r} 0z`;

/** A shape or, with a width, a line. `cut` takes it out of the picture, so it shows the tile behind. */
type Piece = { d: string; width?: number; cut?: true };

const S = {
  food: [
    { d: 'M4 3.4c0-.6.4-1 1-1h6.4c.6 0 1 .4 1 1v5.4c0 1.9-1 3.3-2.7 3.9v7.4a1.5 1.5 0 0 1-3 0v-7.4C5 12.1 4 10.7 4 8.8z' },
    { d: 'M6.85 2v5.6M9.55 2v5.6', width: 1.35, cut: true },
    { d: 'M19.9 3.3v16.8a1.5 1.5 0 0 1-3 0v-5.4h-1.3a1 1 0 0 1-1-1V9.4c0-3.5 1.5-6.3 4-7 .7-.2 1.3.2 1.3.9z' },
  ],
  groceries: [
    { d: 'M7.6 9.5 10.6 3.8M16.4 9.5 13.4 3.8', width: 2 },
    { d: box(2, 8.6, 20, 3.5, 1.5) },
    { d: 'M3.9 13.5h16.2l-1.25 5.7a2.3 2.3 0 0 1-2.25 1.8H7.4a2.3 2.3 0 0 1-2.25-1.8z' },
    { d: 'M9 15.2v3.3M12 15.2v3.3M15 15.2v3.3', width: 1.5, cut: true },
  ],
  shopping: [
    { d: 'M8.3 9V6.7a3.7 3.7 0 0 1 7.4 0V9', width: 1.9 },
    { d: 'M5.7 7.7h12.6a1.5 1.5 0 0 1 1.5 1.36l.95 9.8A2.5 2.5 0 0 1 18.26 21.6H5.74a2.5 2.5 0 0 1-2.49-2.74l.95-9.8A1.5 1.5 0 0 1 5.7 7.7z' },
    { d: 'M8.5 11.3a3.5 3.5 0 0 0 7 0', width: 1.7, cut: true },
  ],
  travel: [
    { d: 'M7.7 18.3 5.9 21.3M16.3 18.3l1.8 3', width: 2 },
    { d: box(4, 2.5, 16, 16, 3.4) },
    { d: box(6.5, 6, 11, 5.2, 1.1), cut: true },
    { d: dot(8.1, 14.8, 1.25), cut: true },
    { d: dot(15.9, 14.8, 1.25), cut: true },
  ],
  health: [
    { d: 'M12 21c-.4 0-.7-.1-1-.4C6 16.3 2 12.9 2 8.7A5.6 5.6 0 0 1 7.6 3c1.7 0 3.3.8 4.4 2.2C13.1 3.8 14.7 3 16.4 3A5.6 5.6 0 0 1 22 8.7c0 4.2-4 7.6-9 11.9-.3.3-.6.4-1 .4z' },
    { d: 'M2 12.3h5.6l1.7-3 2.9 5.4 1.6-2.4H22', width: 1.6, cut: true },
  ],
  invest: [{ d: box(3.2, 13, 4.6, 8, 1.3) }, { d: box(9.7, 8.4, 4.6, 12.6, 1.3) }, { d: box(16.2, 3, 4.6, 18, 1.3) }],
  loan: [
    { d: 'M12.5 2.3 20.9 6.9c.4.2.6.6.6 1V9c0 .5-.4.9-.9.9H3.4a.9.9 0 0 1-.9-.9V7.9c0-.4.2-.8.6-1l8.4-4.6a1 1 0 0 1 1 0z' },
    { d: box(4.9, 11.3, 2.7, 6, 0.6) },
    { d: box(10.65, 11.3, 2.7, 6, 0.6) },
    { d: box(16.4, 11.3, 2.7, 6, 0.6) },
    { d: box(2.8, 18.6, 18.4, 3, 1.2) },
  ],
  insurance: [
    { d: 'M12.7 2.2c1.9 1.5 4.2 2.5 6.5 2.7a1 1 0 0 1 .9 1V12.6c0 5-3.2 7.9-7.7 9.5a1.2 1.2 0 0 1-.8 0c-4.5-1.6-7.7-4.5-7.7-9.5V5.9a1 1 0 0 1 .9-1c2.3-.2 4.6-1.2 6.5-2.7a1.1 1.1 0 0 1 1.4 0z' },
    { d: 'm8.3 12.2 2.7 2.6 4.8-5.3', width: 1.9, cut: true },
  ],
  repeat: [{ d: 'M4 11.2v-.7a4 4 0 0 1 4-4h11.5M20 12.8v.7a4 4 0 0 1-4 4H4.5M16.6 3l3.5 3.5-3.5 3.5M7.4 14l-3.5 3.5 3.5 3.5', width: 2.25 }],
  bills: [
    { d: 'M5.3 2.2 7.5 3.5 9.75 2.2 12 3.5 14.25 2.2 16.5 3.5l2.2-1.3c.4-.2.8 0 .8.5v18.6c0 .5-.4.7-.8.5l-2.2-1.3-2.25 1.3L12 20.5l-2.25 1.3-2.25-1.3-2.2 1.3c-.4.2-.8 0-.8-.5V2.7c0-.5.4-.7.8-.5z' },
    { d: 'M8.3 9h7.4M8.3 13.3h4.6', width: 1.7, cut: true },
  ],
  fun: [
    { d: 'M4 4.8h16a2 2 0 0 1 2 2v2.3a3 3 0 0 0 0 5.8v2.3a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-2.3a3 3 0 0 0 0-5.8V6.8a2 2 0 0 1 2-2z' },
    { d: 'M14 6.8v1.8M14 11.1v1.8M14 15.4v1.8', width: 1.7, cut: true },
  ],
  people: [{ d: dot(12, 7.4, 4.6) }, { d: 'M3.8 20.2c0-3.9 3.5-6.4 8.2-6.4s8.2 2.5 8.2 6.4c0 .8-.6 1.4-1.4 1.4H5.2c-.8 0-1.4-.6-1.4-1.4z' }],
  cash: [{ d: box(1.8, 5.3, 20.4, 13.4, 2.4) }, { d: dot(12, 12, 2.8), cut: true }, { d: dot(5.9, 12, 1.05), cut: true }, { d: dot(18.1, 12, 1.05), cut: true }],
  local: [
    { d: 'M4.7 2.8h14.6c.6 0 1.1.3 1.3.8l1.7 4.3v1.2a3 3 0 0 1-5.15 2.1 3.6 3.6 0 0 1-5.15 0 3.6 3.6 0 0 1-5.15 0A3 3 0 0 1 1.7 9.1V7.9l1.7-4.3c.2-.5.7-.8 1.3-.8z' },
    { d: 'M4 14.2c1.2.2 2.3-.1 3.2-.7 1.5 1 3.4 1 4.8 0 1.4 1 3.3 1 4.8 0 .9.6 2 .9 3.2.7v5.3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z' },
    { d: 'M9.5 22v-3.7a1.2 1.2 0 0 1 1.2-1.2h2.6a1.2 1.2 0 0 1 1.2 1.2V22z', cut: true },
  ],
  unsorted: [
    { d: dot(12, 12, 10) },
    { d: 'M9.1 9.6a2.95 2.95 0 1 1 4.3 2.6c-.9.5-1.4 1-1.4 2', width: 2, cut: true },
    { d: dot(12, 17.2, 1.25), cut: true },
  ],
  /** What a plan is for. */
  video: [{ d: box(2, 4, 20, 16, 4) }, { d: 'M10 8.7v6.6l5.4-3.3z', cut: true }, { d: 'M10 8.7v6.6l5.4-3.3z', width: 1.2, cut: true }],
  music: [{ d: 'M9.2 17.6V6.4l10-2.2v11.2', width: 2.3 }, { d: 'M9.2 9.3 19.2 7V4.2l-10 2.2z' }, { d: dot(6.4, 17.7, 3.1) }, { d: dot(16.4, 15.5, 3.1) }],
  cloud: [{ d: 'M17.6 19.2H7.2a5.2 5.2 0 0 1-.9-10.3 6.4 6.4 0 0 1 12.2 1.3 4.6 4.6 0 0 1-.9 9z' }],
  /** The bar at the bottom, for the page they are on. */
  tab_home: [
    { d: 'M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2.4 2.4 0 0 1-2.4 2.4H5.4A2.4 2.4 0 0 1 3 19z' },
    { d: 'M12 22.6v-6', width: 4, cut: true },
  ],
  tab_calendar: [{ d: 'M8 2.6v3M16 2.6v3', width: 2.2 }, { d: box(2.6, 4, 18.8, 17.6, 2.8) }, { d: 'M6.4 10h11.2', width: 1.7, cut: true }],
  tab_goal: [{ d: dot(12, 12, 10.4) }, { d: dot(12, 12, 6), width: 1.8, cut: true }, { d: dot(12, 12, 2.1), cut: true }],
  tab_more: [{ d: 'M4 7h16M4 12h16M4 17h16', width: 2.7 }],
} satisfies Record<string, Piece[]>;

export type SolidName = keyof typeof S;
export const isSolid = (name: string): name is SolidName => name in S;

/** The filled icons, for a tile. `on` is the tile's colour. */
export function Solid({ name, size = 20, color, on }: { name: SolidName; size?: number; color: string; on: string }) {
  return (
    <Svg viewBox="0 0 24 24" width={size} height={size} fill="none">
      {(S[name] as Piece[]).map(({ d, width, cut }) => {
        const ink = cut ? on : color;
        return width ? <Path key={d} d={d} stroke={ink} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" /> : <Path key={d} d={d} fill={ink} />;
      })}
    </Svg>
  );
}
