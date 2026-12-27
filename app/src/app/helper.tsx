import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { budgetFor, leftFor, pricesOf, regulars, waitingFor, type Watch } from '../core/jobs.ts';
import { clock, dueDay, rupees } from '../core/format.ts';
import type { Wish } from '../core/types.ts';
import { goToShop } from '../features/JobLead.tsx';
import { ChoicePair } from '../features/Renewal.tsx';
import { jobsCopy } from '../i18n/jobs.ts';
import { itemText, productName } from '../i18n/shopping.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useJobs } from '../state/jobs.ts';
import { useNow, useStore } from '../state/store.ts';
import { Screen } from '../ui/Screen.tsx';
import { Card, T, Tap } from '../ui/kit.tsx';
import { c, radius } from '../ui/tokens.ts';

const first = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** One line of a list: what it is, where it stands, and the one thing to do about it. */
function Row({ top, title, children, right, below }: { top: boolean; title: string; children?: ReactNode; right?: ReactNode; below?: ReactNode }) {
  return (
    <View style={{ paddingVertical: 14, gap: 12, borderTopWidth: top ? 0 : 1, borderColor: c.line }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <View style={{ flex: 1, gap: 2 }}><T w="m">{title}</T>{children}</View>
        {right}
      </View>
      {below}
    </View>
  );
}
const Note = ({ children, color = c.sub }: { children: string; color?: string }) => <T size="small" color={color}>{children}</T>;
const Quiet = ({ label, says, onPress }: { label: string; says?: string; onPress: () => void }) => (
  <Tap accessibilityLabel={says} onPress={onPress} style={{ minHeight: 44, minWidth: 44, maxWidth: 130, paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.button, backgroundColor: c.page, alignItems: 'center', justifyContent: 'center' }}>
    <T size="small" w="m" style={{ textAlign: 'center' }}>{label}</T>
  </Tap>
);
const Heading = ({ children, note }: { children: string; note?: string }) => (
  <View style={{ paddingHorizontal: 4, paddingTop: 14, gap: 2 }}><T w="s" size="big" accessibilityRole="header">{children}</T>{note ? <Note>{note}</Note> : null}</View>
);

export default function Helper() {
  const s = useStore();
  const jobs = useJobs();
  const { lang, copy } = useCopy();
  const t = jobsCopy[lang];
  const now = useNow();
  const [gone, setGone] = useState<Watch[]>([]);

  const wishes = [...s.wishes].sort((a, b) => a.readyAt.localeCompare(b.readyAt));
  const isGone = (w: Watch) => !jobs.watches.some((x) => x.id === w.id);
  const watches = [...jobs.watches, ...gone.filter(isGone)].sort((a, b) => a.addedAt.localeCompare(b.addedAt));
  const often = regulars(jobs.bought, now);

  const settle = (w: Wish, how: 'skip' | 'buy') => {
    s[how]({ item: w.item, amount: w.amount, categoryId: w.categoryId, heard: '' });
    s.dropWish(w.id);
  };

  const wishRow = (w: Wish, i: number) => {
    const at = new Date(w.readyAt);
    const hours = Math.max(1, Math.ceil((at.getTime() - now.getTime()) / 3_600_000));
    return (
      <Row key={w.id} top={!i} title={w.item} right={<T w="s">{rupees(w.amount)}</T>}
        below={<ChoicePair choices={[{ label: copy.wishlist.buy, onPress: () => settle(w, 'buy') }, { label: copy.wishlist.skip, onPress: () => settle(w, 'skip') }]} />}>
        <Note>{at <= now ? copy.wishlist.ready : copy.wishlist.waiting(hours, at, clock(at, lang))}</Note>
      </Row>
    );
  };

  const waits = (w: Watch, price: number | undefined, left: number | undefined, unsure?: true) => {
    const why = price === undefined ? (w.limit ? 'limit' : w.from && new Date(`${w.from}T00:00:00`) > now ? 'date' : undefined) : waitingFor(w, price, left, now);
    if (why === 'limit') return t.page.waits.limit(rupees(w.limit!.paise / 100), w.limit!.inclusive);
    if (why === 'date') return t.page.waits.date(new Date(`${w.from}T00:00:00`));
    // With no idea of what is left this month, saying it doesn't fit would be a guess.
    if (why === 'money') return left === undefined ? undefined : t.page.waits.money(budgetFor(w.item));
    return price === undefined ? undefined : unsure ? t.page.waits.perhaps : t.page.waits.nothing;
  };

  const watchRow = (w: Watch, i: number) => {
    const title = first(itemText(w.item, lang));
    if (isGone(w)) return <Row key={w.id} top={!i} title={t.page.stopped(title)} right={<Quiet label={t.page.undo} onPress={() => jobs.restore(w)} />} />;
    const price = pricesOf(w, now, s.demo).at(-1);
    const left = leftFor(w.item, s, now);
    const why = price && waitingFor(w, price.price, left, now);
    const ready = price && !why;
    const status = waits(w, price?.price, left, price?.plusFees);
    const checked = price && t.page.checked(Math.floor((now.getTime() - new Date(price.at).getTime()) / 3_600_000));
    const stop = () => {
      setGone([...gone.filter((x) => x.id !== w.id), w]);
      jobs.stop(w.id);
    };
    return (
      <Row key={w.id} top={!i} title={title} right={<Quiet label={t.page.stop} says={t.page.stopLabel(title)} onPress={stop} />}
        below={ready ? <Tap onPress={() => goToShop(w.id, w.item, price)} style={{ minHeight: 46, borderRadius: radius.button, backgroundColor: c.page, alignItems: 'center', justifyContent: 'center' }}><T w="m">{t.cards.open(price.shop)}</T></Tap> : null}>
        {/* A low price they have no money for, or chose to leave till next month, would only tempt them. */}
        <Note>{!price ? t.page.unchecked : ready || why === 'limit' ? t.page.at(rupees(price.price / 100), price.shop, !!price.plusFees, checked!) : t.page.seen(checked!)}</Note>
        {status ? <Note color={ready ? c.saved : c.sub}>{status}</Note> : null}
      </Row>
    );
  };

  return (
    <Screen title={t.page.title} back>
      {wishes.length + watches.length ? (
        <Card style={{ paddingHorizontal: 16 }}>
          {wishes.map(wishRow)}
          {watches.map((w, i) => watchRow(w, i + wishes.length))}
        </Card>
      ) : <Card style={{ padding: 20, gap: 4 }}><T w="s" size="big">{t.page.none}</T><T color={c.sub}>{t.page.noneNote}</T></Card>}

      {often.length ? (
        <>
          <Heading note={t.page.oftenNote}>{t.page.often}</Heading>
          <Card style={{ paddingHorizontal: 16 }}>
            {often.map((r, i) => {
              const title = first(productName(r.item.query, lang));
              const off = jobs.stopped.includes(r.key);
              const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + r.inDays);
              return (
                <Row key={r.key} top={!i} title={title} right={<Quiet label={off ? t.page.again : t.page.stop} says={off ? undefined : t.page.stopLabel(title)} onPress={() => jobs.follow(r.key, off)} />}>
                  <Note>{off ? t.page.paused : `${t.page.every(r.everyDays)}, ${r.inDays > 0 ? t.page.next(dueDay(r.inDays, next, lang)) : t.page.now}`}</Note>
                </Row>
              );
            })}
          </Card>
        </>
      ) : null}

      <Heading>{t.page.alone}</Heading>
      <Card style={{ paddingHorizontal: 16 }}>
        {t.page.rules.map((r, i) => <Row key={r.title} top={!i} title={r.title} right={<T w="s" color={i ? c.sub : c.saved}>{r.may}</T>}><Note>{r.note}</Note></Row>)}
      </Card>
      {jobs.sample ? <View style={{ paddingHorizontal: 4 }}><Note>{t.page.sample}</Note></View> : null}
    </Screen>
  );
}
