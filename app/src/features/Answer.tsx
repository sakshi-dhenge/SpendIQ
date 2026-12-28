import { View } from 'react-native';
import type { AskAnswer } from '../core/ask.ts';
import { T } from '../ui/kit.tsx';
import { useTone } from '../ui/tone.ts';

/** One answer: the amount or the sentence first, then what it means. */
export function Headline({ a, small }: { a: AskAnswer; small?: boolean }) {
  const tone = useTone();
  return (
    <View>
      <T size={a.after ? (small ? 'title' : 'hero') : small ? 'h1' : 'title'} w="s" color={a.tone === 'low' ? tone.low : tone.ink}>{a.headline}</T>
      {a.after ? <T w="m" color={tone.ink}>{a.after}</T> : null}
    </View>
  );
}
