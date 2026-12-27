import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import Animated, { Easing, LinearTransition, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import { longDate, monthName, rupees } from '../core/format.ts';
import { asWatched, budgetFor, itemKey, leftFor, priceFrom } from '../core/jobs.ts';
import { dayKey } from '../core/money.ts';
import { replyLang } from '../core/replyLang.ts';
import { compareShared } from '../core/shared.ts';
import { offlineJob } from '../core/shopJob.ts';
import type { ShopEvent, ShopJob, ShopOffer, ShopResult } from '../core/shopping.ts';
import type { Lang } from '../core/types.ts';
import { shareCopy } from '../i18n/shared.ts';
import { jobsCopy } from '../i18n/jobs.ts';
import { itemText, packText, productName, shoppingCopy, type ShoppingCopy } from '../i18n/shopping.ts';
import { categoryWords } from '../i18n/words.ts';
import { coach } from '../services/coach.ts';
import { useJobs } from '../state/jobs.ts';
import { now, useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { T, Tap } from '../ui/kit.tsx';
import { NightButton, Rise } from '../ui/night.tsx';
import { radius } from '../ui/tokens.ts';
import { useTone } from '../ui/tone.ts';
import { shopFacts, shopPage } from './shopFacts.ts';

type Step = 'look' | 'when' | 'later' | 'watching' | 'opened';
type Looking = Extract<ShopEvent, { type: 'job' }>;
const inRupees = (paise: number) => Math.round(paise / 100);
const bill = (o: ShopOffer) => o.total ?? o.goods;
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const BAR = 10;
function Bar({ offer, most, best, waiting, still }: { offer?: ShopOffer; most: number; best: boolean; waiting: boolean; still: boolean }) {
  const tone = useTone();
  const [wide, setWide] = useState(0);
  const sweep = useSharedValue(0);
  const grown = useSharedValue(0);
  const cost = offer ? bill(offer) : null;
  useEffect(() => {
    if (waiting && !still) sweep.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }), -1);
    else sweep.value = 0;
  }, [waiting, still, sweep]);
  useEffect(() => { grown.value = cost === null ? 0 : still ? 1 : withDelay(80, withTiming(1, { duration: 560, easing: Easing.out(Easing.cubic) })); }, [cost, still, grown]);
  const light = useAnimatedStyle(() => ({ transform: [{ translateX: (wide + 80) * sweep.value - 80 }] }), [wide]);
  const width = cost === null ? 0 : (wide * cost) / most;
  const bar = useAnimatedStyle(() => ({ width: width * grown.value }), [width]);
  const after = useAnimatedStyle(() => ({ opacity: grown.value, transform: [{ translateX: width * grown.value }] }), [width]);
  return (
    <View onLayout={(e) => setWide(e.nativeEvent.layout.width)} style={{ height: BAR, borderRadius: BAR / 2, overflow: 'hidden', backgroundColor: cost === null ? tone.track : 'transparent' }}>
      {waiting ? <Animated.View style={[{ width: 80, height: BAR, borderRadius: BAR / 2, backgroundColor: tone.idle }, light]} /> : null}
      {offer && cost !== null ? (
        <>
          <Animated.View style={[{ height: BAR, borderRadius: BAR / 2, overflow: 'hidden', flexDirection: 'row' }, bar]}>
            <View style={{ flex: offer.goods!, backgroundColor: best ? tone.ink : tone.quiet }} />
            {offer.fees ? <View style={{ flex: offer.fees, backgroundColor: best ? tone.sub : tone.idle }} /> : null}
          </Animated.View>
          {/* A dashed end: this bill isn't finished, because the shop didn't say what delivery adds. */}
          {offer.fees === null ? <Animated.View style={[{ position: 'absolute', left: 3, top: 0, width: 34, height: BAR, borderRadius: BAR / 2, borderWidth: 1.5, borderStyle: 'dashed', borderColor: tone.quiet }, after]} /> : null}
        </>
      ) : null}
    </View>
  );
}

function noteFor(o: ShopOffer, t: ShoppingCopy, lang: Parameters<typeof productName>[1]) {
  if (o.issues.length && !o.lines.length) return t.row.failed;
  if (o.missing.length) return t.row.missing(t.list(o.missing.map((x) => productName(x, lang))));
  const other = o.lines.find((l) => l.differentPack);
  if (other) return t.row.other(packText(other, lang));
  return o.fees === null ? t.row.noFees : o.fees ? t.row.fees(inRupees(o.fees)) : t.row.free;
}

const GLIDE = LinearTransition.duration(460).easing(Easing.inOut(Easing.cubic));

/** One line per shop. They keep their places while the prices come in, then glide into order: the best one, then by price, then those that didn't say what delivery costs. */
function Rows({ shops, answered, result, t, lang, still }: { shops: string[]; answered: Record<string, string>; result?: ShopResult; t: ShoppingCopy; lang: Lang; still: boolean }) {
  const tone = useTone();
  const offers = result ? [...(result.recommendation ? [result.recommendation] : []), ...result.others] : [];
  const most = Math.max(1, ...offers.map((o) => bill(o) ?? 0)) * 1.04;
  const place = (shop: string) => {
    const o = offers.find((x) => x.shop === shop);
    return !o || bill(o) === null ? Infinity : o === result?.recommendation ? -1 : bill(o)! + (o.total === null ? 1e9 : 0);
  };
  const order = result ? [...shops].sort((a, b) => (place(a) === place(b) ? 0 : place(a) - place(b))) : shops;
  return (
    <View style={{ gap: 18 }}>
      {order.map((shop) => {
        const offer = offers.find((o) => o.shop === shop);
        const best = !!offer && offer === result?.recommendation;
        const cost = offer ? bill(offer) : null;
        const dim = !!result && !best;
        const note = offer ? noteFor(offer, t, lang) : answered[shop] ?? t.row.waiting;
        const price = cost === null ? '' : `${rupees(inRupees(cost))}${offer!.total === null ? '+' : ''}`;
        return (
          <Animated.View key={shop} layout={still ? undefined : GLIDE} accessible accessibilityLabel={[shop, price, note].filter(Boolean).join(', ')} style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
              <T w={dim ? 'm' : 's'} color={dim ? tone.sub : tone.ink}>{shop}</T>
              <T size="small" color={tone.sub} numberOfLines={1} style={{ flex: 1 }}>{note}</T>
              <T w={dim ? 'm' : 's'} color={dim ? tone.sub : tone.ink} style={{ fontVariant: ['tabular-nums'] }}>{price}</T>
            </View>
            <Bar offer={offer} most={most} best={best} waiting={!result && !(shop in answered)} still={still} />
          </Animated.View>
        );
      })}
    </View>
  );
}

/** Brands' own shops each sell their own product, so this is a choice between things and not one thing at many prices. */
const choicesIn = (r?: ShopResult) => r?.origin === 'live' && !!r.recommendation && r.recommendation.lines.length === 1 && r.reason.comparableShops < 2;

function Choices({ result, t, onOpen }: { result: ShopResult; t: ShoppingCopy; onOpen: (o: ShopOffer) => void }) {
  const tone = useTone();
  const offers = [result.recommendation!, ...result.others.filter((o) => o.goods !== null && !o.overLimit)];
  return (
    <View style={{ gap: 8 }}>
      {offers.map((o) => {
        const price = `${rupees(inRupees(bill(o)!))}${o.total === null ? '+' : ''}`;
        // A size nobody asked for is only the one the shop happened to list first.
        const name = result.job.items[0]?.size ? o.lines[0].name : o.lines[0].name.replace(/, size \S+$/i, '');
        const note = `${o.shop}, ${o.fees === null ? t.row.noFees : o.fees ? t.row.fees(inRupees(o.fees)) : t.row.free}`;
        return (
          <Tap key={o.shop} accessibilityRole="link" accessibilityLabel={`${name}, ${price}, ${note}`} onPress={() => onOpen(o)} style={{ borderRadius: radius.button, backgroundColor: tone.row, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <T w="m" color={tone.ink} numberOfLines={2}>{name}</T>
              <T size="small" color={tone.sub} numberOfLines={1}>{note}</T>
            </View>
            <T w="s" color={tone.ink} style={{ fontVariant: ['tabular-nums'] }}>{price}</T>
            <Icon name="next" size={18} color={tone.sub} />
          </Tap>
        );
      })}
    </View>
  );
}

/**
 * Finds what they asked for and says where it costs least, fees and all. A price never comes before the question of
 * whether they need it now, so a bargain can't talk anyone into buying. It only looks: they choose and pay in the shop.
 */
export function ShopAnswer({ heard, shared = false, still, onClose, onList, children }: { heard: string; shared?: boolean; still: boolean; onClose: () => void; onList: () => void; /** Where they can ask again, when there is nothing here to decide. */ children: ReactNode }) {
  const tone = useTone();
  const ledger = useStore();
  // A shared product's name says nothing about the language they speak.
  const lang = shared ? ledger.profile.lang : replyLang(heard, ledger.profile.lang);
  const t = shoppingCopy[lang];
  const request = useMemo(() => offlineJob(heard), [heard]);
  const [job, setJob] = useState<Looking>();
  const [answered, setAnswered] = useState<Record<string, string>>({});
  const [result, setResult] = useState<ShopResult>();
  const [failed, setFailed] = useState(false);
  const [step, setStep] = useState<Step>('look');
  const [decided, setDecided] = useState(false);
  const [seen, setSeen] = useState<string[]>([]);
  const turn = useRef(0);
  const watched = useRef<string>(undefined);

  /** What this search found is the watch's first price, so the shops aren't asked twice. */
  const firstPrice = (id: string, r: ShopResult) => {
    const price = priceFrom(r, now());
    if (price && (!price.sample || useStore.getState().demo)) useJobs.getState().priceSeen(id, price);
  };
  const watch = ({ items: asked, limit }: ShopJob, from?: string, found?: ShopResult) => {
    const looked = asked.length === 1;
    const items = asked.map((item) => asWatched(useJobs.getState().watches, item));
    items.forEach((item) => useJobs.getState().watch({ item, limit, from, looked }));
    if (looked) {
      watched.current = useJobs.getState().watches.find((w) => itemKey(w.item) === itemKey(items[0]))?.id;
      if (found && watched.current) firstPrice(watched.current, found);
    }
    setStep('watching');
  };
  const look = () => {
    const mine = ++turn.current;
    setJob(undefined);
    setAnswered({});
    setResult(undefined);
    setFailed(false);
    if (shared && request.kind !== 'find_product') return setFailed(true);
    void coach.shop(shared ? { kind: 'job', job: request } : { kind: 'text', text: heard }, lang, shopFacts(request.kind), (e) => {
      // The price still counts for a watch when they have already closed this.
      if (e.type === 'result' && watched.current) firstPrice(watched.current, e.result);
      if (mine !== turn.current) return;
      if (e.type === 'job') {
        setJob(e);
        if (!shared && e.job.kind === 'watch_price') watch(e.job);
      } else if (e.type === 'shop') setAnswered((x) => ({ ...x, [e.shop]: e.found.length ? t.row.ready : e.issues.length ? t.row.failed : t.notHere }));
      else setResult(e.result);
    }).catch(() => mine === turn.current && setFailed(true));
  };
  useEffect(() => {
    look();
    return () => { turn.current++; };
  }, []);

  const items = job?.job.items ?? [];
  const lead = items[0] ?? (shared ? request.items[0] : undefined);
  const today = now();
  const left = lead && leftFor(lead, ledger, today);
  const category = lead && ledger.categories.find((c) => c.id === budgetFor(lead));
  const w = category && categoryWords(lang, category);
  const best = result?.recommendation ?? undefined;
  const cost = best ? inRupees(bill(best)!) : 0;
  // Something that doesn't fit this month, or that we can't tell about, is a question of when before it is one of where.
  const quoted = shared && request.limit ? inRupees(request.limit.paise) : undefined;
  const most = job?.job.limit ? inRupees(job.job.limit.paise) : cost;
  const heading = shared && lead ? shareCopy[lang].compare(itemText(lead, lang), quoted) : heard;
  const asks = job?.job.kind === 'find_product' && !!lead && budgetFor(lead) === 'shopping' && !!most && (left === undefined || most > left);
  const at: Step = step === 'look' && asks && !decided ? 'when' : step;
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);

  const choices = choicesIn(result);
  const open = (query: string, offer = best) => {
    if (!offer) return;
    const link = offer.lines.find((l) => l.query === query)?.link ?? null;
    setSeen((x) => [...x, query]);
    setStep('opened');
    if (offer !== best) setResult((r) => r && { ...r, recommendation: offer, others: [r.recommendation!, ...r.others].filter((o) => o !== offer) });
    void Linking.openURL(shopPage(offer.shop, query, link)).catch((e: unknown) => console.warn('Could not open the shop', e));
  };

  const said = ((): { title: string; body?: string } => {
    if (failed) return { title: t.failed, body: t.failedNote };
    if (at === 'when') return { title: t.now.title, body: left === undefined || !w ? undefined : t.now.body(Math.max(0, left), w, longDate(monthEnd, lang)) };
    if (at === 'later') return { title: t.later.title(monthName(nextMonth, lang)), body: t.later.body };
    if (at === 'watching') return { title: t.watching.title(t.list(items.map((i) => productName(i.query, lang)))), body: t.watching.body };
    if (at === 'opened' && best) return { title: t.opened(best.shop), body: t.openedNote };
    if (job && !items.length) return { title: t.unclear, body: t.unclearNote };
    if (job && !job.shops.length) return { title: t.cannot(t.list(items.map((i) => productName(i.query, lang)))), body: t.cannotNote };
    if (!result) return { title: t.checking(job?.shops.length ?? 0) };
    if (best && choices) {
      const prices = [best, ...result.others.filter((o) => !o.overLimit)].flatMap((o) => bill(o) ?? []);
      const from = inRupees(Math.min(...prices));
      const fit = quoted || left === undefined || !w ? '' : from > left ? t.over(from - Math.max(0, left), w) : t.leftAt(from, left - from, w);
      return { title: t.choices(prices.length, from), body: fit };
    }
    if (best) {
      const { feesCouldChangeWinner } = result.reason;
      const hidden = feesCouldChangeWinner ? result.others.find((o) => o.fees === null && o.goods !== null && !o.overLimit) : undefined;
      const dearer = best.total === null ? undefined : result.others.find((o) => o.goods !== null && o.goods < best.goods! && o.total !== null && o.total > best.total!);
      const shop = hidden ? t.unknownFees(hidden.shop) : dearer ? t.dearerByFees(dearer.shop) : '';
      const money = quoted || left === undefined || !w ? '' : cost > left ? t.over(cost - Math.max(0, left), w) : t.leaves(left - cost, w);
      return { title: best.total === null ? t.beforeFees(best.shop, cost) : t.delivered(best.shop, cost), body: [shop, money].filter(Boolean).join(' ') };
    }
    const over = result.others.filter((o) => o.overLimit).sort((a, b) => bill(a)! - bill(b)!)[0];
    // Nothing cheaper than what they shared is good news about what they shared.
    if (over && quoted) return { title: shareCopy[lang].lowest, body: shareCopy[lang].others(inRupees(bill(over)!), over.shop) };
    if (over && job?.job.limit) return { title: t.noneUnder(inRupees(job.job.limit.paise)), body: t.lowest(over.shop, inRupees(bill(over)!)) };
    if (result.others.every((o) => o.issues.length)) return { title: t.failed, body: t.failedNote };
    return { title: t.notFound(t.list(items.filter((i) => !result.missing.length || result.missing.includes(i.query)).map((i) => itemText(i, lang)))), body: t.notFoundNote };
  })();
  if (quoted && at === 'look' && left !== undefined && w && (result || failed || (job && !job.shops.length))) {
    const { after, less } = compareShared(quoted, left, best?.total);
    const fit = after >= 0 ? t.leaves(after, w) : t.over(-after, w);
    said.body = [fit, less && shareCopy[lang].less(less), said.body].filter(Boolean).join(' ');
  }
  // A made-up price is called one out loud too, not only on the screen.
  const priced = result?.origin === 'sample' && at === 'look' && result.others.concat(best ?? []).some((o) => bill(o) !== null);
  const line = said.body || at === 'when' ? [priced && `${t.sample}.`, said.title, said.body].filter(Boolean).join(' ') : '';
  useEffect(() => { if (line) void coach.speak(line, lang); }, [line, lang]);

  const rows = at === 'look' && !failed && job && !!job.shops.length;
  const wait = <NightButton key="wait" flex={1.35} kind="light" label={t.later.watch} onPress={() => job && watch(job.job, at === 'later' ? dayKey(nextMonth) : undefined, result)} />;
  const later = <NightButton key="no" flex={1} label={t.notNow} onPress={onClose} />;
  const c = jobsCopy[lang].cards;
  const buttons = (() => {
    if (at === 'when') return [<NightButton key="wait" flex={1} label={t.now.wait} onPress={() => setStep('later')} />, <NightButton key="need" flex={1} label={t.now.need} onPress={() => { setDecided(true); setStep('look'); }} />];
    if (at === 'later') return [<NightButton key="no" flex={1} label={t.later.no} onPress={onClose} />, wait];
    if (at === 'watching') return [<NightButton key="list" flex={1} label={t.watching.see} onPress={onList} />, <NightButton key="done" flex={1} kind="light" label={t.done} onPress={onClose} />];
    if (at === 'opened' && best) {
      if (budgetFor(lead!) !== 'groceries') return [<NightButton key="done" flex={1} kind="light" label={t.done} onPress={onClose} />];
      return [<NightButton key="no" flex={1} label={c.notYet} onPress={onClose} />, <NightButton key="yes" flex={1} kind="light" label={c.yes} onPress={() => { useJobs.getState().noteBasket(best.shop, items); onClose(); }} />];
    }
    if (failed || (result && !best && result.others.length && result.others.every((o) => o.issues.length))) return [<NightButton key="again" flex={1} label={t.again} onPress={look} />];
    if (!result) return [];
    if (best) return [later, <NightButton key="open" flex={1.35} kind="light" label={t.open(best.shop)} onPress={() => open(lead!.query)} />];
    return job?.job.limit && result.others.some((o) => o.overLimit) ? [later, wait] : [];
  })();
  const asked = t.list(items.map((i) => itemText(i, lang)));
  const gotThem = at === 'opened' && lead && budgetFor(lead) === 'groceries' ? c.gotThem(t.list(items.map((i) => productName(i.query, lang))), items.length > 1 || /s$/.test(lead.query)) : '';
  const nothing = !buttons.length && (!!result || (!!job && !job.shops.length));
  const max = job?.job.limit ? t.watching.under(inRupees(job.job.limit.paise)) : '';

  return (
    <View style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 12, paddingBottom: 16, gap: 22 }} accessibilityLiveRegion="polite">
        <T w="m" color={tone.ink} numberOfLines={2} style={{ fontSize: 15, lineHeight: 20, marginBottom: -10 }}>{heading}</T>
        <Rise key={said.title} still={still}>
          <View style={{ gap: 8 }}>
            <T w="s" color={tone.ink} style={{ fontSize: 30, lineHeight: 37, letterSpacing: -0.9 }}>{said.title}</T>
            {asked && at !== 'opened' ? <T color={tone.sub}>{capital([asked, max].filter(Boolean).join(', '))}</T> : null}
          </View>
        </Rise>
        {rows ? (
          <View style={{ gap: 14 }}>
            <T size="small" color={tone.sub}>{job.origin === 'sample' ? t.sample : t.live}</T>
            {choices ? <Choices result={result!} t={t} onOpen={(o) => open(lead!.query, o)} /> : <Rows shops={job.shops} answered={answered} result={result} t={t} lang={lang} still={still} />}
          </View>
        ) : null}
        {said.body ? <Rise key={said.body} still={still}><T color={tone.ink} style={{ fontSize: 17, lineHeight: 25 }}>{said.body}</T></Rise> : null}
        {at === 'opened' && best ? (
          <View style={{ gap: 8 }}>
            {items.map((i) => (
              <Tap key={i.query} accessibilityRole="link" onPress={() => open(i.query)} style={{ minHeight: 52, borderRadius: radius.button, backgroundColor: tone.row, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <T w="m" color={tone.ink} style={{ flex: 1 }}>{itemText(i, lang)}</T>
                <Icon name={seen.includes(i.query) ? 'check' : 'next'} size={18} color={tone.sub} />
              </Tap>
            ))}
          </View>
        ) : null}
      </ScrollView>
      {buttons.length ? (
        <View style={{ gap: 12, paddingTop: 12 }}>
          {gotThem ? <T w="s" color={tone.ink} style={{ fontSize: 17, lineHeight: 24 }}>{gotThem}</T> : null}
          <View style={{ flexDirection: 'row', gap: 8 }}>{buttons}</View>
        </View>
      ) : nothing ? children : null}
    </View>
  );
}
