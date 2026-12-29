import { router, type Href } from 'expo-router';
import { View } from 'react-native';
import { clock, shortDate } from '../core/format.ts';
import { bankOf } from '../core/banks.ts';
import { dayKey } from '../core/money.ts';
import { isFresh } from '../core/moneyNow.ts';
import type { Lang } from '../core/types.ts';
import { mailCopy } from '../i18n/mail.ts';
import { accountCopy } from '../i18n/accounts.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useStore } from '../state/store.ts';
import { useWhenSeen } from '../ui/useWhenSeen.ts';
import { Amount, Chip, Panel, T, Tap } from '../ui/kit.tsx';
import { fitted, Rolling } from '../ui/Rolling.tsx';
import { Row } from '../ui/Row.tsx';
import { c, PAD } from '../ui/tokens.ts';
import { useAccounts } from './useAccounts.ts';

const SIZE = 24;

/** "6:42 pm" today, "yesterday", and a date before that. */
export function whenTold(at: string, now: Date, lang: Lang) {
  const d = new Date(at);
  const before = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  return dayKey(d) === dayKey(now) ? clock(d, lang) : dayKey(d) === dayKey(before) ? accountCopy[lang].yesterday : shortDate(d, lang);
}

/** The bank and the cards share a page, and what is free has the page that shows where the rest is. */
const open = (of: 'bank' | 'card') => () => router.push({ pathname: '/accounts', params: { of } });
const type = () => router.push('/money?of=bank');

/** What they have and what they owe, side by side on one card. When the bill is late, or a balance is missing, it says so. */
export function Accounts({ now, width }: { now: Date; width: number }) {
  const s = useWhenSeen(useStore());
  const { lang } = useCopy();
  const say = accountCopy[lang];
  const { accounts } = useAccounts(s, now);
  // Until their emails are read to the end, what the cards owe is as unknown as what the bank has.
  const a = accounts.reading ? { ...accounts, cards: [], next: undefined } : accounts;
  const half = a.cards.length ? width / 2 - PAD * 1.5 : width - PAD * 2;
  // Two amounts side by side are one size, or the shorter one would look like more.
  // Where the whole isn't known, what is known stands under its own bank's name, with the day when it is an old one.
  const part = a.inBank === undefined ? a.known : undefined;
  const bank = a.inBank ?? part?.amount;
  const named = !part ? say.bank : `${part.banks > 1 ? say.banks(part.banks) : bankOf(part.account)}${part.at ? `, ${whenTold(part.at, now, lang)}` : ''}`;
  const size = Math.min(...[bank, a.cards.length ? a.onCards : undefined].map((n) => (n === undefined ? SIZE : fitted(n, SIZE, half))));
  const late = a.next && a.next.due < dayKey(now) ? say.was(a.next.left, shortDate(new Date(`${a.next.due}T00:00:00`), lang)) : undefined;
  return (
    <Panel style={{ flexDirection: 'row', gap: PAD, paddingVertical: PAD }}>
      {bank !== undefined ? <Fact label={named} amount={bank} size={size} width={half} onPress={open('bank')} /> : (
        <View style={{ width: half, alignItems: 'flex-start', gap: 4 }}><T size="small" color={c.sub}>{say.bank}</T>{a.reading ? <T size="small">{mailCopy[lang].reading}</T> : <Chip label={say.add} onPress={type} />}</View>
      )}
      {a.cards.length ? <><View style={{ width: 1, backgroundColor: c.edge }} /><Fact label={a.cards.length > 1 ? say.cards : say.card} amount={a.onCards} size={size} width={half} onPress={open('card')} late={late} /></> : null}
    </Panel>
  );
}

/** What nothing else needs, and the way to the sum behind it. The same row stands wherever this is said. */
export function FreeRow({ now, first = true }: { now: Date; first?: boolean }) {
  const s = useWhenSeen(useStore());
  const say = accountCopy[useCopy().lang];
  const { accounts, free: all } = useAccounts(s, now);
  // An old balance can't say what is free today.
  const free = accounts.banks.some((b) => !isFresh(b, now)) ? undefined : all;
  return (
    <Row first={first} onPress={free ? () => router.push('/holds' as Href) : type} title={free ? (free.free < 0 ? say.short : say.free) : say.needs}
      right={free ? <Amount value={Math.abs(free.free)} size="big" w="s" color={free.free < 0 ? c.over : free.free > 0 ? c.saved : undefined} /> : undefined} />
  );
}

function Fact({ label, amount, size, width, onPress, late }: { label: string; amount: number; size: number; width: number; onPress: () => void; late?: string }) {
  return (
    <Tap onPress={onPress} style={{ width }}>
      <T size="small" color={c.sub}>{label}</T>
      <View style={{ height: SIZE * 1.2, justifyContent: 'center' }}><Rolling value={amount} size={size} width={width} /></View>
      {late ? <T size="small" w="m" color={c.over}>{late}</T> : null}
    </Tap>
  );
}
