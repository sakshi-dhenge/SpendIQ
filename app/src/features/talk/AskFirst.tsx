import { router } from 'expo-router';
import { View } from 'react-native';
import { seesCopy } from '../../i18n/sees.ts';
import { talkCopy } from '../../i18n/talk.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { useStore } from '../../state/store.ts';
import { Button, Card, T, Tap, Wide } from '../../ui/kit.tsx';
import { Rise } from '../../ui/night.tsx';
import { c, tall } from '../../ui/tokens.ts';

/** Asked once, with the first question, spoken or typed. After a no, the phone answers typed questions by itself. */
export function AskFirst({ onYes, onNo, still }: { onYes: () => void; onNo: () => void; still: boolean }) {
  const { lang } = useCopy();
  const say = talkCopy[lang].ai;
  const { title, note } = useStore((x) => x.demo) ? say.sample : say;
  const quiet = (label: string, onPress: () => void) => <Tap key={label} onPress={onPress} style={{ minHeight: tall.small, justifyContent: 'center', paddingHorizontal: 12 }}><T size="small" w="m">{label}</T></Tap>;
  return (
    <Rise still={still}>
      <Wide>
        <Card>
          <T size="big" w="s" accessibilityRole="header">{title}</T>
          <T size="small" color={c.sub}>{note}</T>
          <View style={{ paddingTop: 4, gap: 4 }}>
            <Button label={say.on} onPress={onYes} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 16 }}>{quiet(say.off, onNo)}{quiet(seesCopy[lang].title, () => router.push('/sees'))}</View>
          </View>
        </Card>
      </Wide>
    </Rise>
  );
}
