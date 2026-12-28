import { memo, useState } from 'react';
import { View } from 'react-native';
import type { Turn } from '../../ai/agent/types.ts';
import type { Ledger } from '../../core/ask.ts';
import { talkCopy } from '../../i18n/talk.ts';
import { T, Tap, Wide } from '../../ui/kit.tsx';
import { c } from '../../ui/tokens.ts';
import { Unfold } from '../../ui/Unfold.tsx';
import { answerIn, gistOf, timeOf } from './look.ts';
import { Lines, Listed, linesOf } from './Rows.tsx';
import { Thin } from './Thin.tsx';

/** From one question to the next. */
export const BETWEEN = 36;

/** A question they have moved on from: what they asked, the number, its payments in a low strip and what she said. A tap opens the payments again. */
export const Past = memo(function Past({ turn, ledger }: { turn: Turn; ledger: Ledger }) {
  const [open, setOpen] = useState(false);
  const [line, setLine] = useState<string>();
  const say = talkCopy[turn.lang];
  const now = timeOf(turn);
  const { big, after } = gistOf(turn, ledger);
  const look = turn.lead ? undefined : turn.cards.find((x) => x.is === 'look');
  const lines = look && open ? linesOf(look.drawn, look.inside, ledger, now, turn.lang) : [];
  const words = (
    <View style={{ gap: 4 }}>
      <T w="m" color={c.onSky} numberOfLines={open ? undefined : 2}>{turn.heard || say.began}</T>
      {big ? <T color={c.onSky} numberOfLines={2}><T size="h1" w="s">{big}</T>{` ${after ?? ''}`}</T> : after && (turn.lead || after !== turn.say) ? <T w="s" size="big">{after}</T> : null}
      {look ? <View style={{ paddingTop: 4, paddingBottom: 8 }}><Thin d={look.drawn} ledger={ledger} now={now} lang={turn.lang} /></View> : null}
      {turn.lead ? answerIn(turn.say)[1] ? <T color={c.onSky}>{answerIn(turn.say)[1]}</T> : null : turn.say ? <T color={c.onSky}>{turn.say}</T> : null}
      {turn.points?.map((x) => <T key={x} color={c.onSky}>{x}</T>)}
    </View>
  );
  return (
    <View style={{ paddingBottom: BETWEEN }}>
      {look ? <Tap accessibilityLabel={[turn.heard, big, after, turn.say].filter(Boolean).join(', ')} accessibilityHint={say.chats.again(turn.heard)} accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)}>{words}</Tap> : words}
      {look ? (
        <Unfold open={open}>
          <View style={{ paddingTop: 12 }}>
            {look.drawn.as === 'list' ? <Listed d={look.drawn} ledger={ledger} /> : lines.length ? <Lines lines={lines} ledger={ledger} lang={turn.lang} open={line} onOpen={setLine} /> : <Wide>{null}</Wide>}
          </View>
        </Unfold>
      ) : null}
    </View>
  );
});
