import { router, type Href } from 'expo-router';
import { View } from 'react-native';
import { bankOf } from '../core/banks.ts';
import { clock, shortDate } from '../core/format.ts';
import { dayKey } from '../core/money.ts';
import { isFresh } from '../core/moneyNow.ts';
import type { Lang } from '../core/types.ts';
import { accountCopy } from '../i18n/accounts.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useStore } from '../state/store.ts';
import { useWhenSeen } from '../ui/useWhenSeen.ts';
import { Amount, Chip, T, Tap } from '../ui/kit.tsx';
import { fitted, Rolling } from '../ui/Rolling.tsx';
import { Row } from '../ui/Row.tsx';
import { c, PAD, TEXT } from '../ui/tokens.ts';
import { useAccounts } from './useAccounts.ts';

const SIZE = 40;
const GAP = 16;

/** "6:42 pm" today, "yesterday", and a date before that. */
export function whenTold(at: string, now: Date, lang: Lang) {
  const d = new Date(at);
  const before = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  return dayKey(d) === dayKey(now) ? clock(d, lang) : dayKey(d) === dayKey(before) ? accountCopy[lang].yesterday : shortDate(d, lang);
}

/** The bank and the cards share a page, and what is free has the page that shows where the rest is. */
const open = (of: 'bank' | 'card') => () => router.push({ pathname: '/accounts', params: { of } });
const type = () => router.push('/money?of=bank');

/** What they have and what they owe, side by side on the backdrop. */
export function Accounts({ now, width, air }: { now: Date; width: number; /** More air around the facts on a taller phone. */ air: number }) {
  const s = useWhenSeen(useStore());
  const { lang } = useCopy();
  const say = accountCopy[lang];
  const { accounts: a } = useAccounts(s, now);
  const each = (width - TEXT * 2 - GAP) / 2;
  // Two amounts side by side are one size, or the shorter one would look like more.
  const size = Math.min(...[a.inBank, a.cards.length ? a.onCards : undefined].map((n) => (n === undefined ? SIZE : fitted(n, SIZE, each))));
  const [bank] = a.banks;
  const next = a.next;
  const late = !!next && next.due < dayKey(now);
  const due = next ? (late ? say.was : say.due)(next.left, shortDate(new Date(`${next.due}T00:00:00`), lang)) : a.cards.some((k) => k.billed) ? say.paid : say.month;
  return (
    <View style={{ flexDirection: 'row', gap: GAP, paddingHorizontal: PAD, paddingTop: air / 2, paddingBottom: 4 + air / 2 }}>
      {bank && a.inBank !== undefined ? (
        <Fact label={say.bank} amount={a.inBank} size={size} width={each} onPress={open('bank')}
          note={a.banks.length > 1 ? say.banks(a.banks.length) : bank.worked ? say.worked(whenTold(bank.at, now, lang)) : say.told(bankOf(bank.account), whenTold(bank.at, now, lang))} />
      ) : (
        <View style={{ width: each, alignItems: 'flex-start' }}>
          <T w="m">{say.bank}</T>
          <View style={{ paddingVertical: 4, marginLeft: -4 }}><Chip sky label={say.add} onPress={type} /></View>
          <T size="small">{say.addNote}</T>
        </View>
      )}
      {a.cards.length ? <Fact label={a.cards.length > 1 ? say.cards : say.card} amount={a.onCards} size={size} width={each} onPress={open('card')} note={due} low={late} /> : null}
    </View>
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

function Fact({ label, amount, note, size, width, onPress, low }: { label: string; amount: number; note: string; size: number; width: number; onPress: () => void; low?: boolean }) {
  return (
    <Tap onPress={onPress} style={{ width }}>
      <T w="m">{label}</T>
      <View style={{ height: SIZE * 1.2, justifyContent: 'center' }}><Rolling value={amount} size={size} width={width} /></View>
      <T size="small" w={low ? 'm' : 'r'}>{note}</T>
    </Tap>
  );
}
