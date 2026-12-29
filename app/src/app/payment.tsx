import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { asOf } from '../core/days.ts';
import { monthOf } from '../core/book.ts';
import { hasTime } from '../core/details.ts';
import { clock, longDate, rupees } from '../core/format.ts';
import { isOnePayee } from '../core/learned.ts';
import { isFinance, keptApart, NO_BUDGET, type Finance, type Kind } from '../core/merchants.ts';
import { dayKey, goalId, hasGoal, type Payment } from '../core/money.ts';
import type { Spend } from '../core/types.ts';
import { againAt, apartOf, looseOf, splitOf, type SplitPlace } from '../core/where.ts';
import { budgetOptions, Choices } from '../features/Choices.tsx';
import { againLine, detailRows, titleOf, type DetailRow } from '../i18n/details.ts';
import { didCopy } from '../i18n/did.ts';
import { goalCopy } from '../i18n/goal.ts';
import { knowCopy } from '../i18n/know.ts';
import { payeeName } from '../i18n/payee.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { whereCopy } from '../i18n/where.ts';
import { categoryWords } from '../i18n/words.ts';
import { usePlaces } from '../state/places.ts';
import { now, useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { Amount, Badge, CategoryBadge, Chip, COLUMN, feedback, Hair, T, Tap, Toggle } from '../ui/kit.tsx';
import { Segments } from '../ui/Segments.tsx';
import { Sheet } from '../ui/Sheet.tsx';
import type { SolidName } from '../ui/Solid.tsx';
import { Stepper } from '../ui/Stepper.tsx';
import { c } from '../ui/tokens.ts';
import { Turn, Unfold } from '../ui/Unfold.tsx';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/calendar'));
/** The most people one payment is split between. */
const MOST = 12;
/** Of the payments to one place, the latest few. */
const SHOWN = 6;

/** Room for the longest of the names in front of what is known. */
const LABEL = 112;

/** Where a payment belongs: a budget, or one of the things under Other. */
type To = { categoryId: string; kind?: Finance };

/** One payment, or everything paid to one place this month. Moving it is one tap, and holds for that place from then on. */
export default function PaymentSheet() {
  const { id, place, group, back } = useLocalSearchParams<{ id?: string; place?: string; group?: string; back?: string }>();
  const spend = useStore((s) => s.spends.find((x) => x.id === id));
  // It leaves its group when it is moved, and stays the same place here.
  const [all] = useState(() => {
    const { spends, categories } = useStore.getState();
    const at = asOf(Number(back ?? 0), now());
    return place ? [...splitOf(spends, categories, at), ...apartOf(spends, at)].find((r) => r.id === group)?.places.find((p) => p.name === place) : undefined;
  });
  const here = !!(spend ?? all);
  useEffect(() => { if (!here) leave(); }, [here]);
  if (!here) return null;
  return <Sheet onClose={leave}>{spend ? <Tall><One s={spend} /></Tall> : <Place p={all!} group={group!} />}</Sheet>;
}

const financeOf = (group?: string) => (isFinance(group as Kind) ? (group as Finance) : undefined);
const startOf = (s: Spend): To => { const kind = financeOf(keptApart(s)); return kind ? { categoryId: NO_BUDGET, kind } : { categoryId: s.categoryId }; };

function One({ s }: { s: Payment }) {
  const { lang, copy } = useCopy();
  const say = whereCopy[lang];
  const know = knowCopy[lang];
  const { share, goal: picked, otherGoals, payForGoal } = useStore();
  // A payment that was for another of their goals says that one's name.
  const goal = otherGoals.find((g) => goalId(g) === s.goal) ?? picked;
  const day = dayKey(new Date(s.at));
  const [was] = useState({ to: startOf(s), shared: !!s.shared });
  const known = isOnePayee(s);
  const d = new Date(s.at);
  const plan = s.source === 'plan';
  const people = s.shared?.people ?? 1;
  const name = titleOf(s, lang, useStore((x) => x.categories).find((k) => k.id === s.categoryId));
  const facts = detailRows(s, lang, useStore((x) => x.categories).find((k) => k.id === s.categoryId));
  const split = (n: number) => share(s.id, n === 1 && !was.shared ? undefined : n);
  return (
    <>
      <Mover
        name={name} was={was.to} loose={looseOf(s) ?? 'unsorted'}
        note={[longDate(d, lang), plan ? copy.spend.from.plan : hasTime(s) && clock(d, lang)].filter(Boolean).join(', ')}
        amount={s.amount} more={facts.length ? <Facts rows={facts} /> : undefined} aside={s.shared && people > 1 ? copy.of(s.shared.paid) : s.refunded ? say.back(s.refunded.amount) : undefined} once={!known}
        move={(to) => (to.kind ? usePlaces.getState().teach(s.merchant, to, s.id) : useStore.getState().recategorise(s.id, to.categoryId))} />
      {plan ? null : (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 16, paddingTop: 16 }}>
          <Hair />
          <T w="m" style={{ flexShrink: 1 }}>{say.sheet.split}</T>
          <Stepper less={{ label: say.sheet.less, off: people <= 1, onPress: () => split(people - 1) }} more={{ label: say.sheet.more, off: people >= MOST, onPress: () => split(people + 1) }}>
            <T w="s">{know.people(people)}</T>
          </Stepper>
        </View>
      )}
      {plan || !(s.goal === goalId(goal) || (hasGoal(goal) && day >= goal.startedOn)) ? null : (
        <Tap accessibilityRole="switch" aria-checked={!!s.goal} onPress={() => { feedback('tick'); payForGoal(s.id, !s.goal); }} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 16, paddingTop: 16 }}>
          <Hair />
          <T w="m" style={{ flexShrink: 1 }}>{goalCopy[lang].page.wasFor(goal.name)}</T>
          <Toggle on={!!s.goal} />
        </Tap>
      )}
      <Again s={s} />
    </>
  );
}

/** On a short phone, or with large words, all of it can be taller than the screen. It scrolls only then, so a pull down closes it as ever. */
function Tall({ children }: { children: ReactNode }) {
  const most = useWindowDimensions().height * 0.85;
  const [full, setFull] = useState(0);
  return <ScrollView scrollEnabled={full > most} onContentSizeChange={(_, h) => setFull(h)} showsVerticalScrollIndicator={false} style={{ maxHeight: most }}>{children}</ScrollView>;
}

/** Everything else the bank, the shop or they said about it. Only what is known has a line. */
const Facts = ({ rows }: { rows: DetailRow[] }) => (
  <View style={{ gap: 8 }}>
    {rows.map((r) => (
      <View key={r.key} accessible accessibilityLabel={`${r.label}: ${r.value}`} style={{ flexDirection: 'row', gap: 12 }}>
        <T size="small" color={c.sub} style={{ width: LABEL }}>{r.label}</T>
        <T size="small" selectable={r.key === 'ref' || r.key === 'order'} style={{ flex: 1 }}>{r.value}</T>
      </View>
    ))}
  </View>
);

/** How it sits among their own payments. */
function Again({ s }: { s: Payment }) {
  const { lang } = useCopy();
  const { spends, categories } = useStore();
  const again = useMemo(() => againAt(s, spends, categories), [s, spends, categories]);
  const line = again && againLine(s, again, lang);
  const back = monthOf(now()) - monthOf(new Date(s.at));
  if (!line) return null;
  return (
    <View style={{ marginTop: 16, paddingTop: 16 }}>
      <Hair />
      <Tap onPress={() => router.push({ pathname: '/payment', params: { place: again.name, group: again.group, ...(back > 0 && { back }) } })} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <T size="small" w="m" style={{ flexShrink: 1 }}>{line}</T><Icon name="next" size={16} color={c.faint} />
      </Tap>
    </View>
  );
}

function Place({ p, group }: { p: SplitPlace; group: string }) {
  const { lang } = useCopy();
  const say = whereCopy[lang];
  const { categories } = useStore();
  const paid = useStore((x) => x.spends).filter((x) => p.ids.includes(x.id)).sort((a, b) => b.at.localeCompare(a.at));
  const [was] = useState<To>(() => (financeOf(group) ? { categoryId: NO_BUDGET, kind: financeOf(group) } : { categoryId: categories.some((k) => k.id === group) ? group : NO_BUDGET }));
  return (
    <>
      <Mover
        name={payeeName(p.name, lang)} was={was} loose={group as SolidName} amount={p.total}
        note={[say.tag[p.kind ?? 'local'], say.times(p.kind ?? 'local', p.count), p.by === 'ai' && say.move.ai].filter(Boolean).join(', ')}
        move={(to) => { const undos = p.from.map((merchant) => usePlaces.getState().teach(merchant, to)); return () => undos.reverse().forEach((u) => u()); }} />
      {paid.length > 1 ? (
        <View style={{ gap: 8, marginTop: 16, paddingTop: 16 }}>
          <Hair />
          {paid.slice(0, SHOWN).map((x) => (
            <View key={x.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <T size="small" color={c.sub}>{[longDate(new Date(x.at), lang), hasTime(x) && clock(new Date(x.at), lang)].filter(Boolean).join(', ')}</T>
              <T size="small" w="m" style={COLUMN}>{rupees(x.amount)}</T>
            </View>
          ))}
          {paid.length > SHOWN ? <T size="small" color={c.sub}>{say.sheet.earlier(paid.length - SHOWN)}</T> : null}
        </View>
      ) : null}
    </>
  );
}

/** What it is, and the budgets in one line. The one it is in is marked, and the mark slides to the one they tap. */
function Mover({ name, note, more, amount, aside, was, loose, once, move }: {
  name: string; note: string; /** What a tap on the heading opens under it. */ more?: ReactNode; amount: number; aside?: string; was: To; /** Its picture while no budget covers it. */ loose: string;
  /** A person can be paid for many things, so only this payment moves. */ once?: boolean; move: (to: To) => () => void;
}) {
  const { lang } = useCopy();
  const say = whereCopy[lang];
  const categories = useStore((s) => s.categories);
  const [to, setTo] = useState(was);
  const [open, setOpen] = useState(false);
  const undo = useRef<() => void>(undefined);
  const same = (a: To, b: To) => a.categoryId === b.categoryId && a.kind === b.kind;
  const go = (next: To) => {
    if (same(next, to)) return;
    feedback('tick');
    // Each choice starts from how it was, so going back and forth leaves nothing behind.
    undo.current?.();
    undo.current = same(next, was) ? undefined : move(next);
    setTo(next);
  };
  const budget = categories.find((k) => k.id === to.categoryId);
  const moved = !same(to, was);
  const target = budget ? categoryWords(lang, budget).name : to.kind ? say.apart[to.kind] : undefined;
  const picture = budget ? <CategoryBadge icon={budget.icon} size={48} /> : <Badge icon={to.kind ?? (loose === 'subscription' ? 'repeat' : financeOf(loose) || categories.some((k) => k.id === loose) ? 'local' : loose) as SolidName} saved={to.kind === 'invest'} size={48} />;
  return (
    <>
      <Tap disabled={!more} onPress={() => setOpen(!open)} accessibilityState={more ? { expanded: open } : undefined} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {picture}
        <View style={{ flex: 1 }}>
          <T size="big" w="s" numberOfLines={2} accessibilityRole="header">{name}</T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><T size="small" color={c.sub} style={{ flexShrink: 1 }}>{note}</T>{more ? <Turn open={open} /> : null}</View>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Amount value={amount} size="h1" w="s" />
          {aside ? <T size="small" color={c.sub}>{aside}</T> : null}
        </View>
      </Tap>
      {more ? <Unfold open={open}><View style={{ paddingTop: 16 }}>{more}</View></Unfold> : null}
      <View style={{ height: 16 }} />
      <Choices label={say.move.to(name)} options={budgetOptions(categories, lang)} value={budget ? budget.id : NO_BUDGET} onPick={(id) => go({ categoryId: id })} />
      <Unfold open={!budget}>
        <View style={{ paddingTop: 8 }}>
          <Segments options={[['none', say.sheet.none], ['invest', say.sheet.invest], ['loan', say.sheet.loan], ['insurance', say.sheet.insurance]] as [Finance | 'none', string][]} value={to.kind ?? 'none'} onPick={(k) => go({ categoryId: NO_BUDGET, ...(k !== 'none' && { kind: k }) })} />
        </View>
      </Unfold>
      <Unfold open={moved}>
        <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 12 }}>
          <Icon name="check" size={18} color={c.saved} />
          <T size="small" color={c.saved} style={{ flex: 1 }}>{once && target ? say.sheet.once(target) : say.move.done(name, target)}</T>
          <Chip label={didCopy[lang].undo} onPress={() => go(was)} />
        </View>
      </Unfold>
    </>
  );
}
