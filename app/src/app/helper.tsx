import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { basketQuestion, budgetFor, jobCards, leftFor, pricesOf, regulars, waitingFor, type Watch } from '../core/jobs.ts';
import { clock, dueDay, rupees } from '../core/format.ts';
import type { Wish } from '../core/types.ts';
import { goToShop, JobLead } from '../features/JobLead.tsx';
import { ChoicePair } from '../features/Renewal.tsx';
import { Fold } from '../features/start/Fold.tsx';
import { jobsCopy } from '../i18n/jobs.ts';
import { placesCopy } from '../i18n/places.ts';
import { itemText, productName } from '../i18n/shopping.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useJobs } from '../state/jobs.ts';
import { useNow, useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { Screen } from '../ui/Screen.tsx';
import { Card, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { c, radius } from '../ui/tokens.ts';

const first = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** One line of a list: what it is and where it stands. Tapping it opens what can be done about it, or `leads` somewhere else. */
function Row({ top, title, children, right, below, open, leads, onPress }: { top: boolean; title: string; children?: ReactNode; right?: ReactNode; below?: ReactNode; open?: boolean; leads?: boolean; onPress?: () => void }) {
  return (
    <View style={{ borderTopWidth: top ? 0 : 1, borderColor: c.line, paddingBottom: below ? 14 : 0 }}>
      <Tap disabled={!onPress} onPress={onPress} accessibilityState={onPress && !leads ? { expanded: !!open } : undefined} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 56, paddingVertical: 12 }}>
        <View style={{ flex: 1, gap: 2 }}><T w="m">{title}</T>{children}</View>
        {right}
        {onPress ? <View style={{ transform: [{ rotate: leads ? '0deg' : open ? '-90deg' : '90deg' }] }}><Icon name="next" size={16} color={c.sub} /></View> : null}
      </Tap>
      {below}
    </View>
  );
}
const Note = ({ children, color = c.sub }: { children: string; color?: string }) => <T size="small" color={color}>{children}</T>;
/** `main` is the page's one black button: the first thing that is ready to decide. */
const Quiet = ({ label, onPress, main }: { label: string; onPress: () => void; main?: boolean }) => (
  <Tap onPress={onPress} style={{ minHeight: main ? 48 : 44, paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.button, backgroundColor: main ? c.ink : c.page, alignItems: 'center', justifyContent: 'center' }}>
    <T w={main ? 's' : 'm'} color={main ? '#fff' : c.ink} style={{ textAlign: 'center' }}>{label}</T>
  </Tap>
);

export default function Helper() {
  const s = useStore();
  const jobs = useJobs();
  const { lang, copy } = useCopy();
  const t = jobsCopy[lang];
  const now = useNow();
  const still = useReducedMotion();
  const h = placesCopy[lang].helper;
  const [gone, setGone] = useState<Watch[]>([]);
  const [open, setOpen] = useState<string>();
  const toggle = (id: string) => () => setOpen(open === id ? undefined : id);

  const wishes = [...s.wishes].sort((a, b) => a.readyAt.localeCompare(b.readyAt));
  const isGone = (w: Watch) => !jobs.watches.some((x) => x.id === w.id);
  const watches = [...jobs.watches, ...gone.filter(isGone)].sort((a, b) => a.addedAt.localeCompare(b.addedAt));
  const often = regulars(jobs.bought, now);
  // What is running out comes first, with its bill already worked out, in the words Home uses.
  const basket = jobCards(jobs, s, now).find((k) => k.job.kind === 'basket');
  const fitting = (w: Watch) => {
    const price = pricesOf(w, now, s.demo).at(-1);
    return !!price && !waitingFor(w, price.price, leftFor(w.item, s, now), now);
  };
  const main = basket ? undefined : watches.find((w) => !isGone(w) && fitting(w))?.id;
  const ask = (q: string) => () => router.push({ pathname: '/ask', params: { q } });

  const settle = (w: Wish, how: 'skip' | 'buy') => {
    s[how]({ item: w.item, amount: w.amount, categoryId: w.categoryId, heard: '' });
    s.dropWish(w.id);
  };

  const wishRow = (w: Wish, i: number) => {
    const at = new Date(w.readyAt);
    const hours = Math.max(1, Math.ceil((at.getTime() - now.getTime()) / 3_600_000));
    // Once the day is over the question is asked outright. Before that, the answer waits behind the row.
    const ready = at <= now;
    return (
      <Row key={w.id} top={!i} title={w.item} right={<T w="s">{rupees(w.amount)}</T>} open={open === w.id} onPress={ready ? undefined : toggle(w.id)}
        below={ready || open === w.id ? <ChoicePair choices={[{ label: copy.wishlist.buy, onPress: () => settle(w, 'buy') }, { label: copy.wishlist.skip, onPress: () => settle(w, 'skip') }]} /> : null}>
        <Note>{ready ? copy.wishlist.ready : copy.wishlist.waiting(hours, at, clock(at, lang))}</Note>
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
      setOpen(undefined);
    };
    const shown = open === w.id;
    return (
      <Row key={w.id} top={!i} title={title} open={shown} onPress={toggle(w.id)}
        below={shown || w.id === main ? (
          <View style={{ gap: 8 }}>
            {ready ? <Quiet main={w.id === main} label={t.cards.open(price.shop)} onPress={() => goToShop(w.id, w.item, price)} /> : null}
            {shown ? <Quiet label={t.page.stopLabel(title)} onPress={stop} /> : null}
          </View>
        ) : null}>
        {/* A low price they have no money for, or chose to leave till next month, would only tempt them. */}
        <Note>{!price ? t.page.unchecked : ready || why === 'limit' ? t.page.at(rupees(price.price / 100), price.shop, !!price.plusFees, checked!) : t.page.seen(checked!)}</Note>
        {status ? <Note color={ready ? c.saved : c.sub}>{status}</Note> : null}
      </Row>
    );
  };

  return (
    <Screen title={t.page.title} back>
      {jobs.sample ? <View style={{ paddingHorizontal: 4 }}><Note>{t.page.sample}</Note></View> : null}
      {basket ? <Card style={{ padding: 18, gap: 12 }}><JobLead card={basket} /></Card> : null}
      {wishes.length + watches.length ? (
        <Card style={{ paddingHorizontal: 16 }}>
          {wishes.map(wishRow)}
          {watches.map((w, i) => watchRow(w, i + wishes.length))}
        </Card>
      ) : (
        <Card style={{ paddingHorizontal: 16, paddingTop: 16 }}>
          <View style={{ gap: 2, paddingBottom: 6 }}><T w="s" size="big" accessibilityRole="header">{t.page.none}</T><Note>{t.page.does}</Note></View>
          {often.length ? null : <Row top={false} leads title={basketQuestion(jobs, lang, now)} onPress={ask(basketQuestion(jobs, lang, now))}><Note>{t.page.start.basket}</Note></Row>}
          <Row top={false} leads title={t.page.start.watch} onPress={ask(t.page.start.watch)}><Note>{t.page.start.watchNote}</Note></Row>
        </Card>
      )}

      {/* What they buy again and again is one basket, so it is one card with one thing to do. */}
      {often.length ? (
        <Card style={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 16 }}>
          <View style={{ gap: 2, paddingBottom: 6 }}><T w="s" size="big" accessibilityRole="header">{t.page.often}</T><Note>{t.page.oftenNote}</Note></View>
          {often.map((r) => {
            const title = first(productName(r.item.query, lang));
            const off = jobs.stopped.includes(r.key);
            const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + r.inDays);
            const shown = open === r.key;
            return (
              <Row key={r.key} top={false} title={title} open={shown} onPress={toggle(r.key)}
                below={shown ? <Quiet label={off ? t.page.again : t.page.stopLabel(title)} onPress={() => { jobs.follow(r.key, off); setOpen(undefined); }} /> : null}>
                <Note color={!off && r.inDays <= 0 ? c.ink : c.sub}>{off ? t.page.paused : `${t.page.every(r.everyDays)}, ${r.inDays > 0 ? t.page.next(dueDay(r.inDays, next, lang)) : t.page.now}`}</Note>
              </Row>
            );
          })}
          {basket ? null : <View style={{ paddingTop: 6 }}><Quiet label={t.cards.compare} onPress={ask(basketQuestion(jobs, lang, now))} /></View>}
        </Card>
      ) : null}

      <Card style={{ paddingHorizontal: 16 }}>
        <Row top title={t.page.alone} open={open === 'alone'} onPress={toggle('alone')}><Note>{h.promise}</Note></Row>
        <Fold open={open === 'alone'} still={still}>
          {t.page.rules.map((r) => <Row key={r.title} top={false} title={r.title} right={<T w="s" color={r === t.page.rules[0] ? c.saved : c.sub}>{r.may}</T>}><Note>{r.note}</Note></Row>)}
        </Fold>
      </Card>
    </Screen>
  );
}
