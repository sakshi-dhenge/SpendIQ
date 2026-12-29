import { useState } from 'react';
import { View } from 'react-native';
import { stepLine, type AskAnswer } from '../../core/ask.ts';
import { dayKey, toneOf } from '../../core/money.ts';
import type { Plan } from '../../core/plan.ts';
import { rupees } from '../../core/format.ts';
import type { Category, Lang } from '../../core/types.ts';
import { itemWords } from '../../i18n/items.ts';
import { pictureCopy } from '../../i18n/pictures.ts';
import { planCopy } from '../../i18n/plan.ts';
import { categoryWords } from '../../i18n/words.ts';
import { useDid } from '../../state/did.ts';
import { now, useStore } from '../../state/store.ts';
import { Button, CategoryBadge, Panel, SavedBadge, T, Wide } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { c, radius } from '../../ui/tokens.ts';
import { BAR, Drawn, Said, Title, useDraw, type At } from './draw.tsx';
import { budgetColour, planOf, type PlanDrawn } from './figure.ts';

type Slab = { size: number; colour: string };
/** One bar on a scale of `most`, with its name and what it leaves over it. */
function Line({ name, says, tint, slabs, most, at, turn }: { name: string; says: string; tint: string; slabs: Slab[]; most: number; at: At; turn: [number, number] }) {
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><T size="small" w="m" color={c.sub}>{name}</T><T size="small" w="s" color={tint}>{says}</T></View>
      <Drawn at={at} turn={turn} out="left" style={{ flexDirection: 'row', height: BAR, gap: 2, width: `${(100 * slabs.reduce((n, x) => n + x.size, 0)) / most}%` }}>
        {slabs.filter((x) => x.size > 0).map((x, i) => <View key={i} style={{ flexGrow: x.size, flexBasis: 0, minWidth: 4, borderRadius: radius.mark / 2, backgroundColor: x.colour }} />)}
      </Drawn>
    </View>
  );
}

/** The budget now and after it, on one scale. What they want is its own piece, and what other budgets lend for it has their colour. */
function BeforeAfter({ drawn: d, own, cats, item, lang, still }: { drawn: PlanDrawn; own: Category; cats: Category[]; item: string; lang: Lang; still: boolean }) {
  const at = useDraw(still);
  const [say, bar] = [pictureCopy[lang].plan, planCopy[lang].bar];
  const colourOf = (k?: Category) => (k && budgetColour(k.icon)) ?? c.sub;
  const from = d.from.flatMap((id) => cats.find((k) => k.id === id) ?? []);
  const gone = d.spent + d.over;
  const most = Math.max(1, d.spent + d.left, gone + d.wants + d.stays);
  const now = d.over ? bar.over(d.over) : bar.stays(d.left);
  const title = d.short ? say.over : from.length === 1 ? say.from(categoryWords(lang, from[0])) : d.stays ? say.room : say.all;
  const after = d.short ? say.short(d.short) : bar.stays(d.stays);
  /** Little left is amber here too, as on Home and on the budget's own page. */
  const tint = (left: number) => (toneOf(left, own.limit) === 'low' ? c.low : c.ink);
  return (
    <View accessible accessibilityLabel={[title, `${say.now}: ${bar.spent(gone)}, ${now}`, `${bar.takes(d.wants, item)}: ${after}`].join('. ')} style={{ paddingVertical: 12, gap: 12 }}>
      <Title>{title}</Title>
      <Line name={say.now} says={now} tint={d.over ? c.over : tint(d.left)} most={most} at={at} turn={[0, 0.55]} slabs={[{ size: d.spent, colour: c.ink }, { size: d.over, colour: c.over }, { size: d.left, colour: c.track }]} />
      <Line name={say.after} says={after} tint={d.short ? c.over : tint(d.stays)} most={most} at={at} turn={[0.3, 1]} slabs={[
        { size: d.spent, colour: c.ink }, { size: d.over, colour: c.over }, { size: d.own, colour: colourOf(own) }, ...d.lent.map((x) => ({ size: x.amount, colour: colourOf(cats.find((k) => k.id === x.id)) })), { size: Math.min(d.short, d.wants), colour: c.over }, { size: d.stays, colour: c.track },
      ]} />
      {/* The piece has its amount under it, from its beginning or its end, whichever leaves more room. */}
      <Said at={at} from={0.7} style={[{ marginTop: -8 }, gone / most > 0.5 ? { paddingRight: `${Math.max(0, 100 * (1 - (gone + d.wants) / most))}%` } : { paddingLeft: `${(100 * gone) / most}%` }]}>
        <T size="small" color={c.sub} words={[{ text: rupees(d.wants), bold: true }, { text: ` ${item}` }]} style={{ textAlign: gone / most > 0.5 ? 'right' : 'left' }} />
      </Said>
    </View>
  );
}

/** Something they want to do: what it leaves of that budget, what has to change for it, and one tap that changes it all. */
export function PlanCard({ plan, still, lang }: { a: AskAnswer; plan: Plan; still: boolean; lang: Lang }) {
  // The plan is read against the budgets as they were when it was made, so doing it doesn't rewrite its own words.
  const [cats] = useState(() => useStore.getState().categories);
  const { doIt, undo } = useDid.getState();
  const say = planCopy[lang];
  const { want, steps } = plan;
  // Asked of the log, so a chat opened again never offers what is already done.
  const did = useDid((s) => s.log.findLast((d) => !d.undone && JSON.stringify(d.steps) === JSON.stringify(steps))?.id);
  const [moved] = useState(!!did);
  const own = cats.find((x) => x.id === want.categoryId);
  if (!own) return null;
  const drawn = planOf(plan, own.limit, moved);
  if (!drawn) return null;
  // Setting the money aside is the point of it, not one of the changes.
  const others = steps.filter((s) => s.do !== 'set_aside');
  // Money kept for today says it all in the bar and on the button. A later day is worth naming.
  const shown = others.length ? others : steps.filter((s) => did || s.do !== 'set_aside' || s.on !== dayKey(now()));
  return (
    <Wide style={{ gap: 12 }}>
      <Panel>
        <BeforeAfter drawn={drawn} own={own} cats={cats} item={want.item ? say.forItem(itemWords(lang, want.item)) : categoryWords(lang, own).for} lang={lang} still={still} />
        {shown.map((s, i) => {
          const line = stepLine(s, cats, lang, !!did);
          const from = s.do === 'move' && cats.find((k) => k.id === s.from);
          return <Row key={i} icon={did ? <SavedBadge /> : from ? <CategoryBadge icon={from.icon} /> : undefined} title={line.title} note={line.note} />;
        })}
      </Panel>
      {!steps.length ? null : did ? <Button kind="soft" label={say.undo} onPress={() => { undo(did); }} /> : <Button label={steps.length > 1 ? say.doIt : say.keepIt} onPress={() => { doIt(own.id, steps); }} />}
    </Wide>
  );
}
