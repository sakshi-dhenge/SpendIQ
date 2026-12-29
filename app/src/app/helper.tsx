import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { budgetFor, pricesOf, spareFor, waitingFor, type Watch } from '../core/jobs.ts';
import { clock, rupees } from '../core/format.ts';
import { comesFirst } from '../core/moneyNow.ts';
import type { Wish } from '../core/types.ts';
import { decideWish } from '../features/act.ts';
import { goToShop } from '../features/JobLead.tsx';
import { ChoicePair } from '../features/Renewal.tsx';
import { firstWords } from '../i18n/accounts.ts';
import { didCopy } from '../i18n/did.ts';
import { itemWords } from '../i18n/items.ts';
import { jobsCopy } from '../i18n/jobs.ts';
import { placesCopy } from '../i18n/places.ts';
import { itemText, shoppingCopy } from '../i18n/shopping.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { categoryWords } from '../i18n/words.ts';
import { world } from '../state/did.ts';
import { useJobs } from '../state/jobs.ts';
import { justDid } from '../state/justDid.ts';
import { useNow, useStore } from '../state/store.ts';
import { Screen } from '../ui/Screen.tsx';
import { Button, Chip, COLUMN, Section, T, Whisper } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { c } from '../ui/tokens.ts';
import { Listed } from '../ui/Unfold.tsx';

const first = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const Note = ({ children, color = c.sub, w }: { children: string; color?: string; w?: 'm' }) => <T size="small" w={w} color={color}>{children}</T>;

export default function Helper() {
  const s = useStore();
  const jobs = useJobs();
  const { lang, copy } = useCopy();
  const t = jobsCopy[lang];
  const now = useNow();
  const h = placesCopy[lang].helper;
  const [open, setOpen] = useState<string>();
  const toggle = (id: string) => () => setOpen(open === id ? undefined : id);

  const wishes = [...s.wishes].sort((a, b) => a.readyAt.localeCompare(b.readyAt));
  const watches = [...jobs.watches].sort((a, b) => a.addedAt.localeCompare(b.addedAt));
  const fitting = (w: Watch) => {
    const price = pricesOf(w, now, s.demo).at(-1);
    return !!price && !waitingFor(w, price.price, spareFor(w.item, price.price, world(), now), now);
  };
  // The first watch that is ready carries the page's one button.
  const main = watches.find(fitting)?.id;
  const idea = shoppingCopy[lang].idea;
  const ask = (q: string) => () => router.push({ pathname: '/ask', params: { q } });

  const settle = (w: Wish, how: 'skip' | 'buy') => {
    const name = categoryWords(lang, s.categories.find((k) => k.id === w.categoryId) ?? s.categories[0]).name;
    justDid(didCopy[lang][how === 'buy' ? 'bought' : 'stays'](w.amount, name), decideWish(w, how));
  };

  const wishRow = (w: Wish, i: number) => {
    const at = new Date(w.readyAt);
    const hours = Math.max(1, Math.ceil((at.getTime() - now.getTime()) / 3_600_000));
    // Once the day is over the question is asked outright. Before that, the answer waits behind the row.
    const ready = at <= now;
    const answers = <ChoicePair choices={[{ label: copy.wishlist.buy, onPress: () => settle(w, 'buy') }, { label: copy.wishlist.skip, onPress: () => settle(w, 'skip') }]} />;
    return (
      <Row
        first={!i} title={itemWords(lang, w.item)} note={ready ? copy.wishlist.ready : copy.wishlist.waiting(hours, at, clock(at, lang))}
        right={<T w="s" style={COLUMN}>{rupees(w.amount)}</T>} arrow={ready ? 'room' : 'open'}
        open={open === w.id} onPress={ready ? undefined : toggle(w.id)} below={ready ? answers : undefined}>
        {ready ? undefined : answers}
      </Row>
    );
  };

  const waits = (w: Watch, price: number | undefined, left: number | undefined, unsure?: true) => {
    const why = price === undefined ? (w.limit ? 'limit' : w.from && new Date(`${w.from}T00:00:00`) > now ? 'date' : undefined) : waitingFor(w, price, left, now);
    if (why === 'limit') return t.page.waits.limit(rupees(w.limit!.paise / 100), w.limit!.inclusive);
    if (why === 'date') return t.page.waits.date(new Date(`${w.from}T00:00:00`));
    // With no idea of what is left this month, saying it doesn't fit would be a guess.
    const needed = why === 'money' && comesFirst((price ?? 0) / 100, world(), now);
    if (needed) return firstWords(needed, lang, now).title.replace(/[.।]$/, '');
    if (why === 'money') return left === undefined ? undefined : t.page.waits.money(budgetFor(w.item));
    return price === undefined ? undefined : unsure ? t.page.waits.perhaps : t.page.waits.nothing;
  };

  const watchRow = (w: Watch, i: number) => {
    const title = first(itemText(w.item, lang));
    const price = pricesOf(w, now, s.demo).at(-1);
    const left = spareFor(w.item, price?.price ?? 0, world(), now);
    const why = price && waitingFor(w, price.price, left, now);
    const ready = price && !why;
    const status = waits(w, price?.price, left, price?.plusFees);
    const checked = price && t.page.checked(Math.floor((now.getTime() - new Date(price.at).getTime()) / 3_600_000));
    const stop = () => {
      jobs.stop(w.id);
      justDid(t.page.stopped(title), () => jobs.restore(w));
      setOpen(undefined);
    };
    const leads = w.id === main && ready;
    return (
      <Row
        first={!i} title={title} open={open === w.id} onPress={toggle(w.id)}
        note={(
          <>
            {/* A low price they have no money for, or chose to leave till next month, would only tempt them. */}
            <Note>{!price ? t.page.unchecked : ready || why === 'limit' ? t.page.at(rupees(price.price / 100), price.shop, !!price.plusFees, checked!) : t.page.seen(checked!)}</Note>
            {status ? <Note color={ready ? c.ink : c.sub} w={ready ? 'm' : undefined}>{status}</Note> : null}
          </>
        )}
        below={leads ? <Button label={t.cards.open(price.shop)} onPress={() => goToShop(w.id, w.item, price)} /> : undefined}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {ready && !leads ? <Chip label={t.cards.open(price.shop)} onPress={() => goToShop(w.id, w.item, price)} /> : null}
          <Chip label={t.page.stopLabel(title)} onPress={stop} />
        </View>
      </Row>
    );
  };

  const listed = [...wishes.map((w, i) => ({ key: w.id, node: wishRow(w, i) })), ...watches.map((w, i) => ({ key: w.id, node: watchRow(w, i + wishes.length) }))];
  return (
    <Screen title={t.page.title} back>
      {listed.length ? <Section><Listed items={listed} /></Section> : null}
      <Section>
        {listed.length ? null : <View style={{ paddingVertical: 12 }}><T w="s" size="big" accessibilityRole="header">{t.page.none}</T><Note>{t.page.does}</Note></View>}
        <Row first={!!listed.length} title={idea} note={t.page.start.basket} onPress={ask(idea)} />
        {listed.length ? null : <Row title={t.page.start.watch} note={t.page.start.watchNote} onPress={ask(t.page.start.watch)} />}
      </Section>

      <Section>
        <Row first title={t.page.alone} note={h.promise} open={open === 'alone'} onPress={toggle('alone')}>
          <View>
            {t.page.rules.map((r, i) => <Row key={r.title} title={r.title} note={r.note} right={<T size="small" w="m" color={i ? c.sub : c.ink}>{r.may}</T>} />)}
          </View>
        </Row>
      </Section>
      {jobs.sample ? <Whisper>{t.page.sample}</Whisper> : null}
    </Screen>
  );
}
