import { useState } from 'react';
import { View } from 'react-native';
import { bankOf } from '../core/banks.ts';
import { cardIdOf, cardOf, cardsOfBank, givesBack, OTHER_CARD, sourceOf, type Rate } from '../core/cards.ts';
import { monthName, oneDecimal } from '../core/format.ts';
import { bankCard, cardsCopy } from '../i18n/cards.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useCards } from '../state/cards.ts';
import { useNow, useStore } from '../state/store.ts';
import { Chip, COLUMN, Panel, T } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { c } from '../ui/tokens.ts';

/** Shops named in a title. Under one there is room for two. */
const NAMES = 3;

/** Which card this is, asked once and only if the bank never said, and what it gives back where they shop. */
export function CardBack({ account }: { account: string }) {
  const { told, spends } = useStore();
  const now = useNow();
  const { lang } = useCopy();
  const { picked, pick } = useCards();
  const say = cardsCopy[lang];
  const [open, setOpen] = useState(false);
  const wallet = { told, spends, cards: picked };
  const known = cardsOfBank(account, now);
  if (!known.length) return null;
  const card = cardOf(wallet, account, now);
  const other = cardIdOf(wallet, account) === OTHER_CARD;
  const bank = bankCard(bankOf(account), lang);
  const lines = card ? givesBack(card, spends, now) : [];
  const read = card && new Date(`${card.checked}T00:00:00`);
  const label = (rate: Rate, places: string[]) => (rate.where === 'named' ? places.slice(0, NAMES).join(', ') : say.where[rate.where]);
  const under = (rate: Rate, places: string[]) => [
    rate.where === 'named' || rate.where === 'rest' ? '' : places.slice(0, 2).join(', '),
    rate.least ? say.from(rate.least) : '', rate.cap ? say.upTo(rate.cap) : '',
  ].filter(Boolean).join('. ');
  return (
    <Panel>
      <Row first title={card ? card.name : other ? say.another(bank) : say.which(bank)} note={card ? say.gives : other ? say.unknown : say.whichNote} open={open} onPress={() => setOpen(!open)}>
        {lines.length ? <View style={{ marginTop: -12 }}>{lines.map(({ rate, places }, i) => <Row first={!i} key={`${rate.where}${rate.percent}${places[0]}`} title={label(rate, places)} note={under(rate, places)} right={<T w="s" style={COLUMN}>{`${oneDecimal(rate.percent)}%`}</T>} />)}</View> : null}
        {card && read ? <T size="small" color={c.sub}>{[lines.length ? '' : say.none, say.source(sourceOf(card), `${monthName(read, lang)} ${read.getFullYear()}`, !card.secondHand)].filter(Boolean).join(' ')}</T> : null}
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {[...known.map((k) => [k.id, k.name]), [OTHER_CARD, say.other]].map(([id, name]) => (
            <Chip key={id} pick label={name} on={card ? id === card.id : other && id === OTHER_CARD} onPress={() => { pick(account, id); setOpen(false); }} />
          ))}
        </View>
      </Row>
    </Panel>
  );
}
