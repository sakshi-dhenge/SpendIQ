import { View } from 'react-native';
import { Chip } from './kit.tsx';

export type Choice = { label: string; onPress: () => void };

/** The answers under a thing to decide, the same on every page: the likely one is given last and stands first, on the left. `lead` fills it in, and without that they weigh the same. */
export function ChoicePair({ choices, lead }: { choices: Choice[]; lead?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {[...choices].reverse().map((x, i) => <Chip key={x.label} {...x} on={lead && !i} />)}
    </View>
  );
}
