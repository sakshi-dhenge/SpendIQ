import { PixelRatio, type TextStyle } from 'react-native';

/** The colours of the paper, and nothing else is printed on it. */
export const PAPER = '#e9eae7';
export const INK = '#14161c';
export const RED = '#b3141d';
export const TRACK = '#b9bab8';

export const FONTS = { mast: 'PaperMast', head: 'PaperHead', headDeva: 'PaperHeadDeva', text: 'PaperText', italic: 'PaperTextItalic', textDeva: 'PaperTextDeva', button: 'AnekDevanagari_600SemiBold' } as const;

/** `shape` is width over height. */
export const PICTURES = {
  storm: { source: require('../../../../assets/recap/paper/storm.webp'), shape: 990 / 758 },
  carrier: { source: require('../../../../assets/recap/paper/carrier.webp'), shape: 900 / 1275 },
  tap: { source: require('../../../../assets/recap/paper/tap.webp'), shape: 960 / 815 },
  trophy: { source: require('../../../../assets/recap/paper/trophy.webp'), shape: 900 / 1079 },
  rosette: { source: require('../../../../assets/recap/paper/rosette.webp'), shape: 900 / 1222 },
  suitcase: { source: require('../../../../assets/recap/paper/suitcase.webp'), shape: 1020 / 858 },
};

/** Everything grows with the width of the phone. `tight` is a short phone or enlarged text: lines close up and what can be missed goes. */
export type Sheet = { side: number; room: number; cq: number; tight: boolean };
export function sheetOf(width: number, height: number): Sheet {
  const side = Math.max(width < 374 ? 18 : 24, (width - 480) / 2);
  const room = width - side * 2;
  return { side, room, cq: (room + 48) / 100, tight: height < 566 || (height < 680 && PixelRatio.getFontScale() > 1.05) };
}

/** `line` is in parts of the size, and `apart` in points. */
export const set = (font: string, size: number, line: number, apart = 0): TextStyle => ({ fontFamily: font, fontSize: size, lineHeight: Math.round(size * line), letterSpacing: apart });
export const BUTTON = set(FONTS.button, 18, 24 / 18);
/** White letters on black look closer than they are. */
export const OPEN: TextStyle = { letterSpacing: 0.6 };
