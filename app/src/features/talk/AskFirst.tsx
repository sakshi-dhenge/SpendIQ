import { talkCopy } from '../../i18n/talk.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { Button, Card, Pair, T, Wide } from '../../ui/kit.tsx';
import { Rise } from '../../ui/night.tsx';
import { c } from '../../ui/tokens.ts';

/** Asked once, with the first question, spoken or typed. After a no, the phone answers typed questions by itself. */
export function AskFirst({ onYes, onNo, still }: { onYes: () => void; onNo: () => void; still: boolean }) {
  const say = talkCopy[useCopy().lang].ai;
  return (
    <Rise still={still}>
      <Wide>
        <Card>
          <T w="m">{say.title}</T>
          <T color={c.sub}>{say.note}</T>
          <Pair><Button kind="soft" label={say.off} onPress={onNo} /><Button label={say.on} onPress={onYes} /></Pair>
        </Card>
      </Wide>
    </Rise>
  );
}
