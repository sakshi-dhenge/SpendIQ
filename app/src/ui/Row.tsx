import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Icon, type IconName } from './Icon.tsx';
import { Badge, Hair, T, Tap, Toggle } from './kit.tsx';
import type { SolidName } from './Solid.tsx';
import { c, tall } from './tokens.ts';
import { Turn, Unfold } from './Unfold.tsx';

const GAP = 12;
/** Where the words start when there is a picture before them. */
const WORDS = tall.picture + GAP;
const ARROW = 16;

/**
 * One line of a list on a card. There is one kind of row in the app, so what it says about itself is always the same: an
 * arrow to the right goes somewhere, an arrow down opens here, a switch turns, and a row with none of them only tells.
 */
export function Row({ icon, title, note, right, act, below, onPress, open, children, first, label, hint, on, role = 'switch', compact, arrow = !onPress || on !== undefined || (act && open === undefined) ? 'none' : open === undefined ? 'go' : 'open' }: {
  /** A name gets the usual tile. */
  icon?: IconName | SolidName | ReactNode; title: ReactNode; note?: ReactNode;
  /** Said at the end of the line, such as an amount. */
  right?: ReactNode;
  /** A button that does it right away: at the end of the line, or under the words of a row with an arrow that opens it. */
  act?: ReactNode;
  /** Always there under the words. */
  below?: ReactNode;
  onPress?: () => void;
  /** Whether `children` are on show. Leave it out for a row that goes somewhere. */
  open?: boolean; children?: ReactNode;
  first?: boolean; label?: string; hint?: string;
  /** Makes the row a switch, drawn at its end unless `right` draws it another way. Without `onPress` it can't be turned. */
  on?: boolean; role?: 'switch' | 'checkbox' | 'radio';
  /** `room` keeps the place of an arrow, so amounts stay in line in a list where other rows have one. */
  arrow?: 'go' | 'open' | 'room' | 'none';
  /** Tighter vertical room for a short laptop sidebar, still 44 tall to tap. */
  compact?: boolean;
}) {
  const turns = on !== undefined;
  const opens = open !== undefined && !!onPress;
  const under = open !== undefined && arrow !== 'none';
  const line = { flex: 1, flexDirection: 'row', alignItems: 'center', gap: GAP, minHeight: compact ? 44 : tall.row, paddingVertical: compact ? 8 : 12 } as const;
  const state = turns ? ({ accessibilityRole: role, accessibilityState: { checked: on, disabled: !onPress }, 'aria-checked': on } as const) : opens ? ({ accessibilityState: { expanded: !!open }, 'aria-expanded': !!open } as const) : null;
  const inside = (
    <>
      {icon ? <View style={{ width: tall.picture, alignItems: 'center' }}>{typeof icon === 'string' ? <Badge icon={icon as IconName | SolidName} /> : icon}</View> : null}
      <View style={{ flex: 1 }}>
        {typeof title === 'string' ? <T w="m">{title}</T> : title}
        {typeof note === 'string' ? note ? <T size="small" color={c.sub}>{note}</T> : null : note}
      </View>
      {right ?? (turns ? <Toggle on={on} /> : null)}
      {arrow === 'open' ? <Turn open={!!open} /> : arrow === 'go' ? <Icon name="next" size={ARROW} color={c.faint} /> : arrow === 'room' ? <View style={{ width: ARROW }} /> : null}
    </>
  );
  return (
    <View>
      {first ? null : <Hair from={icon ? WORDS : 0} />}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: GAP }}>
        {onPress ? <Tap accessibilityLabel={label} accessibilityHint={hint} {...state} onPress={onPress} style={line}>{inside}</Tap> : <View accessible={turns || !!label || undefined} accessibilityLabel={label} {...state} style={line}>{inside}</View>}
        {under ? null : act}
      </View>
      {below || children ? (
        <View style={{ marginLeft: icon ? WORDS : 0 }}>
          {act && under ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 12 }}>{act}</View> : null}
          {below ? <View style={{ paddingBottom: 12 }}>{below}</View> : null}
          {children ? <Unfold open={!!open}><View style={{ gap: compact ? 8 : 12, paddingBottom: compact ? 8 : 12 }}>{children}</View></Unfold> : null}
        </View>
      ) : null}
    </View>
  );
}
