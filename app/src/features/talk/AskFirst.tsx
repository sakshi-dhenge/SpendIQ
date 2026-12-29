import { talkCopy } from '../../i18n/talk.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { useStore } from '../../state/store.ts';
import { Card, T, Wide } from '../../ui/kit.tsx';
import { Rise } from '../../ui/night.tsx';
import { c } from '../../ui/tokens.ts';
import { ChoicePair } from '../Renewal.tsx';

/** Asked once, with the first question, spoken or typed. After a no, the phone answers typed questions by itself. */
export function AskFirst({ onYes, onNo, still }: { onYes: () => void; onNo: () => void; still: boolean }) {
  const say = talkCopy[useCopy().lang].ai;
  const { title, note } = useStore((x) => x.demo) ? say.sample : say;
  return (
    <Rise still={still}>
      <Wide>
        <Card>
          <T w="m">{title}</T>
          <T color={c.sub}>{note}</T>
          <ChoicePair lead choices={[{ label: say.off, onPress: onNo }, { label: say.on, onPress: onYes }]} />
        </Card>
      </Wide>
    </Rise>
  );
}
