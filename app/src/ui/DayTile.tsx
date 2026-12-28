import { View } from 'react-native';
import { shortDate } from '../core/format.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { T } from './kit.tsx';
import { c, radius, tall } from './tokens.ts';

/** A day where a row has its picture, as on a wall calendar: the number over the month. */
export function DayTile({ on, soon }: { on: Date; /** Today or tomorrow. */ soon?: boolean }) {
  const { lang } = useCopy();
  const [day, month] = shortDate(on, lang).split(' ');
  return (
    <View style={{ width: tall.picture, height: tall.picture, borderRadius: radius.mark, backgroundColor: soon ? c.ink : c.soft, alignItems: 'center', justifyContent: 'center' }}>
      <T w="s" color={soon ? c.page : c.ink} style={{ marginBottom: -4 }}>{day}</T>
      <T size="tiny" color={soon ? c.page : c.sub}>{month}</T>
    </View>
  );
}
