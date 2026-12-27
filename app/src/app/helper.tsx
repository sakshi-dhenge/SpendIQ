import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { basketQuestion, budgetFor, jobCards, leftFor, pricesOf, regulars, waitingFor, type Watch } from '../core/jobs.ts';
import { clock, dueDay, rupees } from '../core/format.ts';
import type { Wish } from '../core/types.ts';
import { goToShop, JobLead } from '../features/JobLead.tsx';
import { Listed, OpenRow, Quiet, Whisper } from '../features/Open.tsx';
import { ChoicePair } from '../features/Renewal.tsx';
import { Suggestion } from '../features/Suggestion.tsx';
import { itemWords } from '../i18n/items.ts';
import { jobsCopy } from '../i18n/jobs.ts';
import { placesCopy } from '../i18n/places.ts';
import { itemText, productName } from '../i18n/shopping.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useJobs } from '../state/jobs.ts';
import { useNow, useStore } from '../state/store.ts';
import { Screen } from '../ui/Screen.tsx';
import { Button, Chip, COLUMN, Row, Section, T } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

const first = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const Note = ({ children, color = c.sub, w }: { children: string; color?: string; w?: 'm' }) => <T size="small" w={w} color={color}>{children}</T>;

export default function Helper() {
  const s = useStore();
  const jobs = useJobs();
  const { lang, copy } = useCopy();
  const t = jobsCopy[lang];
  const now = useNow();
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
  // With no basket to decide, the first watch that is ready carries the page's one button.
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
    const answers = <View style={{ paddingBottom: 16 }}><ChoicePair choices={[{ label: copy.wishlist.buy, onPress: () => settle(w, 'buy') }, { label: copy.wishlist.skip, onPress: () => settle(w, 'skip') }]} /></View>;
    return (
      <OpenRow
        first={!i} title={itemWords(lang, w.item)} note={ready ? copy.wishlist.ready : copy.wishlist.waiting(hours, at, clock(at, lang))}
        right={<T w="m" style={[COLUMN, ready ? { marginRight: 28 } : null]}>{rupees(w.amount)}</T>}
        open={open === w.id} onPress={ready ? undefined : toggle(w.id)} always={ready ? answers : undefined}>
        {answers}
      </OpenRow>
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
    if (isGone(w)) return <Row first={!i} title={<T w="m" color={c.sub}>{t.page.stopped(title)}</T>} right={<Quiet label={t.page.undo} onPress={() => jobs.restore(w)} />} />;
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
    const leads = w.id === main && ready;
    return (
      <OpenRow
        first={!i} title={title} open={open === w.id} onPress={toggle(w.id)}
        note={(
          <>
            {/* A low price they have no money for, or chose to leave till next month, would only tempt them. */}
            <Note>{!price ? t.page.unchecked : ready || why === 'limit' ? t.page.at(rupees(price.price / 100), price.shop, !!price.plusFees, checked!) : t.page.seen(checked!)}</Note>
            {status ? <Note color={ready ? c.ink : c.sub} w={ready ? 'm' : undefined}>{status}</Note> : null}
          </>
        )}
        always={leads ? <View style={{ paddingBottom: 16 }}><Button label={t.cards.open(price.shop)} onPress={() => goToShop(w.id, w.item, price)} /></View> : undefined}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 16 }}>
          {ready && !leads ? <Chip label={t.cards.open(price.shop)} onPress={() => goToShop(w.id, w.item, price)} /> : null}
          <Chip label={t.page.stopLabel(title)} onPress={stop} />
        </View>
      </OpenRow>
    );
  };

  const listed = [...wishes.map((w, i) => ({ key: w.id, node: wishRow(w, i) })), ...watches.map((w, i) => ({ key: w.id, node: watchRow(w, i + wishes.length) }))];
  return (
    <Screen title={t.page.title} back>
      {basket ? <View><Suggestion><JobLead card={basket} /></Suggestion></View> : null}
      {listed.length ? (
        <Section><Listed items={listed} /></Section>
      ) : (
        <Section>
          <View style={{ gap: 2, paddingTop: 16, paddingBottom: 10 }}><T w="s" size="big" accessibilityRole="header">{t.page.none}</T><Note>{t.page.does}</Note></View>
          {often.length ? null : <Row title={basketQuestion(jobs, lang, now)} note={t.page.start.basket} onPress={ask(basketQuestion(jobs, lang, now))} />}
          <Row title={t.page.start.watch} note={t.page.start.watchNote} onPress={ask(t.page.start.watch)} />
        </Section>
      )}

      {/* What they buy again and again is one basket, so it is one list with one thing to do. */}
      {often.length ? (
        <Section label={t.page.often}>
          {often.map((r, i) => {
            const title = first(productName(r.item.query, lang));
            const off = jobs.stopped.includes(r.key);
            const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + r.inDays);
            const due = r.inDays <= 0;
            return (
              <OpenRow
                key={r.key} first={!i} title={title} note={off ? t.page.paused : t.page.every(r.everyDays)} open={open === r.key} onPress={toggle(r.key)}
                // The card above already says these are due.
                right={off || (due && basket) ? undefined : <T size="small" w={due ? 'm' : 'r'} color={due ? c.ink : c.sub}>{first(due ? t.page.now : t.page.next(dueDay(r.inDays, next, lang)))}</T>}>
                <View style={{ flexDirection: 'row', paddingBottom: 16 }}><Chip label={off ? t.page.again : t.page.stopLabel(title)} onPress={() => { jobs.follow(r.key, off); setOpen(undefined); }} /></View>
              </OpenRow>
            );
          })}
          {basket ? null : <Row title={t.cards.compare} onPress={ask(basketQuestion(jobs, lang, now))} />}
        </Section>
      ) : null}

      <Section>
        <OpenRow first title={t.page.alone} note={h.promise} open={open === 'alone'} onPress={toggle('alone')}>
          <View style={{ paddingBottom: 6 }}>
            {t.page.rules.map((r, i) => <Row key={r.title} title={r.title} note={r.note} right={<T size="small" w="m" color={i ? c.sub : c.ink}>{r.may}</T>} />)}
          </View>
        </OpenRow>
      </Section>
      {jobs.sample ? <Whisper>{t.page.sample}</Whisper> : null}
    </Screen>
  );
}
