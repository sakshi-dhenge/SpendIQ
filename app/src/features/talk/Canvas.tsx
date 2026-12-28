import { router } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { PixelRatio, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import type { AskAnswer } from '../../core/ask.ts';
import { rupees, shortDate } from '../../core/format.ts';
import { budgetOf, paymentsOf, pictureOf, place, together, TO_LABEL } from '../../core/marks.ts';
import { draw, drawAll, type Drawn } from '../../core/screen.ts';
import type { CategoryIcon } from '../../core/types.ts';
import { factLine } from '../../i18n/about.ts';
import { talkCopy } from '../../i18n/talk.ts';
import { Strip } from '../../moment/Strip.tsx';
import { stripHeight, type StripMode } from '../../moment/strip.ts';
import { useAbout } from '../../state/about.ts';
import { idOf } from '../../core/about.ts';
import { Icon } from '../../ui/Icon.tsx';
import { Chip, T, Tap } from '../../ui/kit.tsx';
import { Rise } from '../../ui/night.tsx';
import { Rolling } from '../../ui/Rolling.tsx';
import { c, categoryColour, partColour } from '../../ui/tokens.ts';
import { Big } from '../Coach.tsx';
import type { Talk, Turn, useLedger } from '../useTalk.ts';
import { leadOf, namesIn } from './look.ts';
import { HEIGHT, Marks, MarkNames, type Doing } from './Marks.tsx';
import { Lines, Listed, linesOf, nameOf } from './Rows.tsx';

const EASE = Easing.bezier(0.32, 0.72, 0, 1);
/** From the words above to the picture, and from its names to the card. */
const ABOVE = 20;
const BELOW = 12;
const NAMES = 24;
const HERO = 48;

/** A budget's own colour, between the light one of its part of a bar and the dark one of its icon, so it holds on every sky. */
const colourOf = (icon: CategoryIcon) => {
  const [light, dark] = [partColour[icon] ?? partColour.local, categoryColour[icon].fg].map((x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)));
  return `#${dark.map((d, i) => Math.round(d + (light[i] - d) * 0.3).toString(16).padStart(2, '0')).join('')}`;
};

type Ledger = ReturnType<typeof useLedger>;

/** A question gets smaller as its answer arrives. */
function Shrinks({ still, children }: { still: boolean; children: ReactNode }) {
  const p = useSharedValue(still ? 1 : 0);
  useEffect(() => { if (!still) p.value = withTiming(1, { duration: 420, easing: EASE }); }, [still, p]);
  const style = useAnimatedStyle(() => ({ opacity: 0.3 + 0.7 * p.value, transform: [{ scale: 1.5 - 0.5 * p.value }] }));
  return <Animated.View style={[{ transformOrigin: [0, 0, 0] }, style]}>{children}</Animated.View>;
}

/** The drawings of an answer. The first is the one in the picture, and a total is shown with what it is made of. */
function useDrawn(turn: Turn | undefined, l: Ledger, now: Date) {
  return useMemo(() => {
    const [first, ...rest] = turn ? drawAll({ looks: turn.looks }, l, now) : [];
    const inside = (d: Drawn) => (d.as === 'total' || (d.as === 'sum' && d.count) ? draw({ as: 'split', of: d.of, by: d.of.budget || d.of.names ? 'place' : 'budget' }, l, now) : undefined);
    return { first, inside: first && inside(first), rest: rest.map((d) => ({ d, inside: inside(d) })) };
  }, [turn?.n, turn?.looks, l, now.getTime()]);
}

/** What they asked, the answer at large size, the payments it is made of, and the few lines worth opening. */
export function Canvas({ talk, ledger, now, title, below, strip, still }: {
  talk: Talk; ledger: Ledger; now: Date;
  /** At rest, while they speak, and for an answer that isn't about spending. */
  title?: ReactNode; below?: ReactNode; strip: StripMode; still: boolean;
}) {
  const { look, before, reply: lang, asked, listening, hearing, thinking, levels, noted } = talk;
  const say = talkCopy[lang];
  const [width, setWidth] = useState(0);
  const { first, inside, rest } = useDrawn(look, ledger, now);
  const { first: old } = useDrawn(before, ledger, now);
  const answered = !!look && !!first;
  const lead = answered ? leadOf(first, ledger, now, look.lang) : undefined;
  const fold = before && old ? leadOf(old, ledger, now, before.lang).fold : undefined;

  /** The payments come out of the voice in the order they were made, and only then gather. */
  const [gathered, setGathered] = useState<number>();
  const [picked, setPicked] = useState<number>();
  const [open, setOpen] = useState<string>();
  const [on, setOn] = useState(look?.n);
  if (on !== look?.n) { setOn(look?.n); setPicked(undefined); setOpen(undefined); }
  const text = 14 * Math.min(1.2, PixelRatio.getFontScale());
  const picture = useMemo(() => {
    if (!first || !width) return undefined;
    const whole = pictureOf(first, ledger, now, namesIn(ledger, now, look!.lang));
    if (!whole) return undefined;
    const box = { width, height: HEIGHT, text };
    const icon = ledger.categories.find((x) => x.id === budgetOf(first, whole, ledger))?.icon;
    return { whole: place(whole, box), start: place(together(whole, paymentsOf(first.of, ledger, now)), box), colour: icon ? colourOf(icon) : c.ink };
  }, [first, ledger, now.getTime(), look?.lang, width, text]);
  const simple = first?.as === 'total' || first?.as === 'list' || first?.as === 'sum';
  /** A follow-up regroups at once: its payments are already there. */
  const wait = !!picture && !simple && !still && !before && gathered !== look?.n;
  const placed = wait ? picture.start : picture?.whole;
  const doing: Doing = listening ? (hearing ? 'voice' : 'line') : thinking ? 'think' : placed ? 'show' : talk.words ? 'line' : 'none';
  const [colour, setColour] = useState<string>(c.ink);
  if (picture && picture.colour !== colour) setColour(picture.colour);

  const shows = answered ? picture?.whole : undefined;
  const room = doing === 'none' ? (strip.m === 'none' ? 0 : ABOVE + stripHeight(strip)) : shows ? ABOVE + shows.height + TO_LABEL + NAMES : ABOVE + HEIGHT;
  const y = useSharedValue(0);
  const [placedOnce, setPlacedOnce] = useState(false);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));

  const mark = picked === undefined ? undefined : shows?.marks[picked];
  const one = mark?.ids.length === 1 ? ledger.spends.find((s) => s.id === mark.ids[0]) : undefined;
  const lines = first ? linesOf(first, inside, ledger, now, look?.lang ?? lang) : [];
  const enter = () => {
    if (one) return router.push({ pathname: '/payment', params: { id: one.id } });
    setOpen(lines.find((x) => mark && x.ids.includes(mark.ids[0]))?.key);
  };
  const pick = (i: number | undefined) => { if (i !== undefined && !shows?.marks[i]?.ids.length) return; if (i !== undefined && i === picked) enter(); else setPicked(i); };
  const caption = mark && (one ? [nameOf(one), shortDate(new Date(one.at), lang), rupees(one.amount)] : [say.payments(mark.ids.length), rupees(ledger.spends.filter((s) => mark.ids.includes(s.id)).reduce((n, s) => n + s.amount, 0))]).join(', ');
  const facts = useAbout((x) => x.book.facts);
  const kept = noted ? facts.filter((f) => noted.told.some((x) => idOf(x) === idOf(f))) : [];

  return (
    <View accessibilityLiveRegion="polite" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View onLayout={(e) => { const to = e.nativeEvent.layout.height + ABOVE; y.value = still || !placedOnce ? to : withTiming(to, { duration: 420, easing: EASE }); setPlacedOnce(true); }}>
        {fold ? (
          <Rise key={`before-${before!.n}`} still={still}>
            <Tap accessibilityLabel={say.back(fold.join(', '))} onPress={talk.back} hitSlop={{ top: 8, bottom: 4 }} style={{ minHeight: 36, flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
              <T size="small" w="m" color={c.onSky} numberOfLines={1} style={{ flex: 1 }}>{fold[0]}</T>
              <T size="small" w="m" color={c.onSky} numberOfLines={1}>{fold[1]}</T>
            </Tap>
          </Rise>
        ) : null}
        {answered ? <Shrinks key={`asked-${look.n}`} still={still}><T w="m" color={c.onSky} numberOfLines={2}>{asked}</T></Shrinks> : <View style={{ minHeight: listening || thinking || talk.words ? 112 : 0 }}>{title}</View>}
        {/* The number stays here from one answer to the next, so only the digits that differ turn. */}
        <View style={answered ? null : { height: 0, opacity: 0, overflow: 'hidden' }} aria-hidden={!answered} importantForAccessibility={answered ? 'auto' : 'no-hide-descendants'}>
          <View style={lead?.text !== undefined ? { height: 0, opacity: 0, overflow: 'hidden' } : { paddingTop: 4 }}>{width ? <Rolling value={lead?.amount ?? 0} size={HERO} width={width} /> : null}</View>
          {lead ? (
            <Rise key={`lead-${look?.n}`} still={still}>
              {lead.text !== undefined ? <T size="hero" w="s" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>{lead.text}</T> : null}
              <T color={c.onSky}>{lead.after}</T>
            </Rise>
          ) : null}
        </View>
      </View>
      {/* The blocks float over the room kept for them, so they slide to their next place. */}
      <View accessible={!!shows} accessibilityRole={shows ? 'image' : undefined} accessibilityLabel={shows ? first?.as === 'sum' ? `${lead?.text ?? rupees(lead?.amount ?? 0)} ${lead?.after}` : say.picture(shows.marks.reduce((n, m) => n + m.ids.length, 0), Math.max(...shows.marks.map((m) => m.ids.length))) : undefined} style={{ height: room }} />
      {width ? (
        <Animated.View pointerEvents={shows ? 'box-none' : 'none'} style={[{ position: 'absolute', top: 0, left: 0, right: 0 }, slide]}>
          <Marks at={`${look?.n}-${wait ? 'start' : 'whole'}`} doing={doing} placed={doing === 'show' ? placed : undefined} width={width} colour={doing === 'show' ? picture!.colour : colour} levels={levels as SharedValue<number[]> | undefined} picked={picked} still={still} onPick={pick} onRest={() => setGathered(look?.n)} />
          {shows && !wait ? (
            <View pointerEvents="box-none" style={{ position: 'absolute', top: shows.height, left: 0, right: 0 }}>
              {caption ? (
                <Tap onPress={enter} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: TO_LABEL, alignSelf: 'flex-start', maxWidth: '100%' }}>
                  <T size="small" w="s" numberOfLines={1} style={{ flexShrink: 1 }}>{caption}</T>
                  <Icon name="next" size={16} color={c.ink} />
                </Tap>
              ) : <MarkNames placed={shows} at={`${look!.n}`} still={still} />}
            </View>
          ) : null}
          {doing === 'none' && strip.m !== 'none' ? <View style={{ position: 'absolute', top: 0, left: 0, right: 0 }}><Strip mode={strip} width={width} still={still} /></View> : null}
        </Animated.View>
      ) : null}
      {answered ? (
        <Rise key={`rows-${look.n}`} still={still}>
          <View style={{ gap: 16, paddingTop: BELOW }}>
            {first.as === 'list' ? <Listed d={first} ledger={ledger} /> : <Lines lines={lines} ledger={ledger} lang={look.lang} open={open} onOpen={setOpen} />}
            {rest.map(({ d, inside }, i) => <More key={i} d={d} inside={inside} ledger={ledger} now={now} lang={look.lang} same={JSON.stringify(d.of) === JSON.stringify(first.of)} />)}
          </View>
        </Rise>
      ) : null}
      {kept.length ? (
        <Rise still={still}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 16 }}>
            <View style={{ flex: 1 }}><T size="small" color={c.onSky}>{say.noted}</T>{kept.map((f) => <T key={idOf(f)} w="m">{factLine(f, lang, ledger.categories)}</T>)}</View>
            <Chip sky label={say.undo} onPress={noted!.undo} />
          </View>
        </Rise>
      ) : null}
      {below}
    </View>
  );
}

/** What else they asked in the same breath: smaller, and without a picture. */
function More({ d, inside, ledger, now, lang, same }: { d: Drawn; inside?: Drawn; ledger: Ledger; now: Date; lang: Turn['lang']; /** The same money looked at another way, so its amount was already said. */ same: boolean }) {
  const [open, setOpen] = useState<string>();
  const lead = leadOf(d, ledger, now, lang);
  return (
    <View style={{ gap: 12 }}>
      {same && lead.amount !== undefined ? null : <View><Big small>{lead.text ?? rupees(lead.amount ?? 0)}</Big><T color={c.onSky}>{lead.after}</T></View>}
      {d.as === 'list' ? <Listed d={d} ledger={ledger} /> : <Lines lines={linesOf(d, inside, ledger, now, lang)} ledger={ledger} lang={lang} open={open} onOpen={setOpen} />}
    </View>
  );
}

/** An answer that isn't about what was spent keeps the ticks it always had. */
export const stripOf = (a: AskAnswer): StripMode => (a.fraction <= 0 || a.plan ? { m: 'none' } : a.tone === 'saved' ? { m: 'goal', base: Math.min(1, a.fraction), add: 0 } : { m: 'left', left: Math.min(1, a.fraction), take: 0, slim: false });
