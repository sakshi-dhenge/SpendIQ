import { View } from 'react-native';
import { shortDate } from '../core/format.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { T } from './kit.tsx';
import { c, radius, tall } from './tokens.ts';

/** A day where a row has its picture, as on a wall calendar: the number over the month. */
export function DayTile({ on, soon }: { on: Date; /** It leaves within two days, so it is amber, as everywhere. */ soon?: boolean }) {
  const { lang } = useCopy();
  const [day, month] = shortDate(on, lang).split(' ');
  return (
    <View style={{ width: tall.picture, height: tall.picture, borderRadius: radius.mark, backgroundColor: soon ? c.lowBar[0] : c.soft, alignItems: 'center', justifyContent: 'center' }}>
      <T w="s" color={soon ? c.low : c.ink} style={{ marginBottom: -4 }}>{day}</T>
      <T size="tiny" color={soon ? c.low : c.sub}>{month}</T>
    </View>
  );
}
