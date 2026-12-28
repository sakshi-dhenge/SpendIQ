import { router } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { PixelRatio, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import type { Turn } from '../../ai/agent/types.ts';
import type { AskAnswer, Ledger } from '../../core/ask.ts';
import { rupees, shortDate } from '../../core/format.ts';
import { place, TO_LABEL } from '../../core/marks.ts';
import type { Lang } from '../../core/types.ts';
import { talkCopy } from '../../i18n/talk.ts';
import { Strip } from '../../moment/Strip.tsx';
import { stripHeight, type StripMode } from '../../moment/strip.ts';
import { Icon } from '../../ui/Icon.tsx';
import { T, Tap } from '../../ui/kit.tsx';
import { Rise } from '../../ui/night.tsx';
import { Rolling } from '../../ui/Rolling.tsx';
import { c } from '../../ui/tokens.ts';
import { Headline } from '../Answer.tsx';
import { Big } from '../Coach.tsx';
import { LookRows, Rest } from './Cards.tsx';
import { answerIn, gistOf, leadOf, timeOf } from './look.ts';
import { HEIGHT, Marks, MarkNames, type Doing } from './Marks.tsx';
import { paintingOf } from './picture.ts';
import { linesOf, nameOf } from './Rows.tsx';

const EASE = Easing.bezier(0.32, 0.72, 0, 1);
/** From the words above to the picture, and from its names to the card. */
const ABOVE = 20;
const BELOW = 12;
const NAMES = 24;
const HERO = 48;
/** A number leads. A sentence this long is read, so it is smaller. */
const LONG = 80;
/** Longer than this isn't a headline any more. */
const SHORT = 120;

/** A question gets smaller as its answer arrives. */
function Shrinks({ still, children }: { still: boolean; children: ReactNode }) {
  const p = useSharedValue(still ? 1 : 0);
  useEffect(() => { if (!still) p.value = withTiming(1, { duration: 420, easing: EASE }); }, [still, p]);
  const style = useAnimatedStyle(() => ({ opacity: 0.3 + 0.7 * p.value, transform: [{ scale: 1.5 - 0.5 * p.value }] }));
  return <Animated.View style={[{ transformOrigin: [0, 0, 0] }, style]}>{children}</Animated.View>;
}

/** Words alone: the first sentence is the answer, and the others are read after it. */
function Said({ text }: { text: string }) {
  const [first, more] = answerIn(text);
  if (first.length > SHORT || !more) return <Big small={text.length > LONG}>{text}</Big>;
  return <View style={{ gap: 12 }}><Big small={first.length > LONG}>{first}</Big><T color={c.onSky}>{more}</T></View>;
}

/** An answer that isn't about what was spent keeps the ticks it always had. */
const stripOf = (a: AskAnswer): StripMode => (a.fraction <= 0 || a.plan ? { m: 'none' } : a.tone === 'saved' ? { m: 'goal', base: Math.min(1, a.fraction), add: 0 } : { m: 'left', left: Math.min(1, a.fraction), take: 0, slim: false });

/**
 * The end of the conversation: the voice while they speak, the wave while she works, and then the answer at large size, with
 * the payments it is made of and the few lines worth opening. The same blocks are all three.
 */
export function Live({ turn, before, ledger, lang, asked, working, listening, hearing, thinking, levels, rest, still }: {
  turn?: Turn; /** The one above it. Its payments are known, so they needn't be introduced again. */ before?: Turn;
  ledger: Ledger; lang: Lang;
  asked: string; /** What she is doing right now. */ working?: string;
  listening: boolean; hearing: boolean; thinking: boolean; levels?: SharedValue<number[]>;
  /** What stands here when nothing was asked. */
  rest: ReactNode; still: boolean;
}) {
  const say = talkCopy[turn?.lang ?? lang];
  const [width, setWidth] = useState(0);
  // When her words are the answer, every card is only support, and stands in the list under them.
  const first = turn?.lead ? undefined : turn?.cards[0];
  const look = first?.is === 'look' ? first : undefined;
  const now = turn ? timeOf(turn) : undefined;
  const lead = look && now ? leadOf(look.drawn, ledger, now, turn!.lang) : undefined;

  /** The payments come out of the voice in the order they were made, and only then gather. */
  const [gathered, setGathered] = useState<string>();
  const [picked, setPicked] = useState<number>();
  const [open, setOpen] = useState<string>();
  const at = turn && look ? `${turn.id}-${look.id}` : undefined;
  const [on, setOn] = useState(at);
  if (on !== at) { setOn(at); setPicked(undefined); setOpen(undefined); }
  const text = 14 * Math.min(1.2, PixelRatio.getFontScale());
  const picture = useMemo(() => {
    const painting = look && now && width ? paintingOf(look.drawn, ledger, now, turn!.lang) : undefined;
    if (!painting) return undefined;
    const box = { width, height: HEIGHT, text };
    return { whole: place(painting.picture, box), start: place(painting.start(), box), colour: painting.colour };
  }, [look?.drawn, ledger, now?.getTime(), turn?.lang, width, text]);
  const simple = look?.drawn.as === 'total' || look?.drawn.as === 'list' || look?.drawn.as === 'sum';
  /** A follow-up regroups at once: its payments are already there. */
  const wait = !!picture && !simple && !still && before?.cards[0]?.is !== 'look' && gathered !== at;
  const placed = wait ? picture.start : picture?.whole;
  const speaking = listening || thinking;
  const doing: Doing = turn ? (placed ? 'show' : 'none') : listening ? (hearing ? 'voice' : 'line') : thinking ? 'think' : 'none';
  const [colour, setColour] = useState<string>(c.ink);
  if (picture && picture.colour !== colour) setColour(picture.colour);

  const shows = turn ? picture?.whole : undefined;
  const strip: StripMode = first?.is === 'answer' ? stripOf(first.a) : { m: 'none' };
  const room = doing === 'none' ? (strip.m === 'none' ? 0 : ABOVE + stripHeight(strip)) : shows ? ABOVE + shows.height + TO_LABEL + NAMES : ABOVE + HEIGHT;
  const y = useSharedValue(0);
  const [placedOnce, setPlacedOnce] = useState(false);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));

  const mark = picked === undefined ? undefined : shows?.marks[picked];
  const one = mark?.ids.length === 1 ? ledger.spends.find((s) => s.id === mark.ids[0]) : undefined;
  const enter = () => {
    if (one) return router.push({ pathname: '/payment', params: { id: one.id } });
    if (look && now) setOpen(linesOf(look.drawn, look.inside, ledger, now, turn!.lang).find((x) => mark && x.ids.includes(mark.ids[0]))?.key);
  };
  const pick = (i: number | undefined) => { if (i !== undefined && !shows?.marks[i]?.ids.length) return; if (i !== undefined && i === picked) enter(); else setPicked(i); };
  const caption = mark && (one ? [nameOf(one), shortDate(new Date(one.at), lang), rupees(one.amount)] : [say.payments(mark.ids.length), rupees(ledger.spends.filter((s) => mark.ids.includes(s.id)).reduce((n, s) => n + s.amount, 0))]).join(', ');

  const question = turn && (turn.heard || say.began) ? <Shrinks key={`asked-${turn.id}`} still={still}><T w="m" color={c.onSky} numberOfLines={3}>{turn.heard || say.began}</T></Shrinks> : null;
  const { big, after } = turn && !look ? gistOf(turn, ledger) : {};
  /** An answer without a picture: its amount or its main sentence, large. */
  const title = turn && !look && !(first?.is === 'answer' && first.a.plan) ? (
    <Rise key={`title-${turn.id}-${first?.id ?? ''}`} still={still}>
      <View style={{ paddingTop: 4 }}>
        {first?.is === 'answer' ? <Headline a={first.a} /> : big ? <><T size="hero" w="s" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>{big}</T><T color={c.onSky}>{after}</T></> : first?.is === 'done' ? null : <Said text={turn.say} />}
      </View>
    </Rise>
  ) : null;

  return (
    <View accessibilityLiveRegion="polite" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View onLayout={(e) => { const to = e.nativeEvent.layout.height + ABOVE; y.value = still || !placedOnce ? to : withTiming(to, { duration: 420, easing: EASE }); setPlacedOnce(true); }}>
        {turn ? <>{question}{title}</> : <View style={{ minHeight: speaking ? 112 : 0 }}>{speaking ? <Big small={asked.length > LONG}>{asked || (listening ? (hearing ? say.listening : '…') : '…')}</Big> : rest}</View>}
        {/* The number stays here from one answer to the next, so only the digits that differ turn. */}
        <View style={look ? null : { height: 0, opacity: 0, overflow: 'hidden' }} aria-hidden={!look} importantForAccessibility={look ? 'auto' : 'no-hide-descendants'}>
          <View style={lead?.text !== undefined ? { height: 0, opacity: 0, overflow: 'hidden' } : { paddingTop: 4 }}>{width ? <Rolling value={lead?.amount ?? 0} size={HERO} width={width} /> : null}</View>
          {lead ? (
            <Rise key={`lead-${at}`} still={still}>
              {lead.text !== undefined ? <T size="hero" w="s" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>{lead.text}</T> : null}
              <T color={c.onSky}>{lead.after}</T>
            </Rise>
          ) : null}
        </View>
      </View>
      {/* The blocks float over the room kept for them, so they slide to their next place. */}
      <View accessible={!!shows} accessibilityRole={shows ? 'image' : undefined} accessibilityLabel={shows ? look?.drawn.as === 'sum' ? `${lead?.text ?? rupees(lead?.amount ?? 0)} ${lead?.after}` : say.picture(shows.marks.reduce((n, m) => n + m.ids.length, 0), Math.max(...shows.marks.map((m) => m.ids.length))) : undefined} style={{ height: room }} />
      {width ? (
        <Animated.View pointerEvents={shows ? 'box-none' : 'none'} style={[{ position: 'absolute', top: 0, left: 0, right: 0 }, slide]}>
          <Marks at={`${at}-${wait ? 'start' : 'whole'}`} doing={doing} placed={doing === 'show' ? placed : undefined} width={width} colour={doing === 'show' ? picture!.colour : colour} levels={levels} picked={picked} still={still} onPick={pick} onRest={() => setGathered(at)} />
          {shows && !wait ? (
            <View pointerEvents="box-none" style={{ position: 'absolute', top: shows.height, left: 0, right: 0 }}>
              {caption ? (
                <Tap onPress={enter} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: TO_LABEL, alignSelf: 'flex-start', maxWidth: '100%' }}>
                  <T size="small" w="s" numberOfLines={1} style={{ flexShrink: 1 }}>{caption}</T>
                  <Icon name="next" size={16} color={c.ink} />
                </Tap>
              ) : <MarkNames placed={shows} at={at!} still={still} />}
            </View>
          ) : null}
          {doing === 'none' && strip.m !== 'none' ? <View style={{ position: 'absolute', top: 0, left: 0, right: 0 }}><Strip mode={strip} width={width} still={still} /></View> : null}
        </Animated.View>
      ) : null}
      {thinking && !turn && working ? <Rise key={working} still={still}><T w="m" color={c.onSky} style={{ marginTop: -24 }}>{working}</T></Rise> : null}
      {look ? <Rise key={`rows-${at}`} still={still}><View style={{ paddingTop: BELOW }}><LookRows card={look} ledger={ledger} turn={turn!} open={open} onOpen={setOpen} /></View></Rise> : null}
      {turn ? <Rise key={`rest-${turn.id}-${turn.cards.length}`} still={still}><Rest turn={turn} ledger={ledger} still={still} /></Rise> : null}
    </View>
  );
}

/** Whether her sentence is already the large words of the page, so it isn't written twice. */
export const saidLarge = (turn: Turn) => !!turn.lead || !turn.cards.length || turn.cards.every((x) => x.is === 'web');
