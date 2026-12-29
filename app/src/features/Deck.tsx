import { useId, useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { bankOf } from '../core/banks.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { accountCopy } from '../i18n/accounts.ts';
import { Amount, T, Tap } from '../ui/kit.tsx';
import { bankColour, c, cardMark, EDGE, PAD, radius } from '../ui/tokens.ts';

export type Account = { name: string; credit: boolean; amount?: number; note: string };

/** As a real card is, 1.586 wide for each 1 high, but a little flatter so the page under it shows. */
const SHAPE = 1.72;
/** How much of the next card looks in from the side. */
const PEEK = 40;
/** Room for the shadow, which a scrolling row would cut off. */
const SHADOW = 32;

/** Every account as the card people know it by. One is in front, and the page below is about that one. */
export function Deck({ accounts, at, onAt }: { accounts: Account[]; at: number; onAt: (i: number) => void }) {
  const window = useWindowDimensions();
  const [width, setWidth] = useState(Math.min(window.width, 430));
  const row = useRef<ScrollViewInstance>(null);
  const many = accounts.length > 1;
  const each = width - EDGE * 2 - (many ? PEEK : 0);
  const end = accounts.length * (each + EDGE) + EDGE - width;
  const stops = accounts.map((_, i) => Math.min(i * (each + EDGE), Math.max(0, end)));
  const place = (i: number, animated: boolean) => row.current?.scrollTo({ x: stops[i], animated });
  const { lang } = useCopy();
  const say = accountCopy[lang].page;
  return (
    <View style={{ marginHorizontal: -EDGE, gap: 12 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <ScrollView ref={row} horizontal showsHorizontalScrollIndicator={false} scrollEnabled={many} decelerationRate="fast" snapToOffsets={stops} scrollEventThrottle={16}
        onContentSizeChange={() => place(at, false)}
        onScroll={(e) => {
          const x = e.nativeEvent.contentOffset.x;
          const near = stops.reduce((best, s, i) => (Math.abs(s - x) < Math.abs(stops[best] - x) ? i : best), 0);
          if (near !== at) onAt(near);
        }}
        style={{ marginBottom: -SHADOW }} contentContainerStyle={{ paddingHorizontal: EDGE, paddingBottom: SHADOW, gap: EDGE }}>
        {accounts.map((a, i) => (
          <Tap key={a.name} onPress={() => place(i, true)} disabled={i === at} accessibilityLabel={[bankOf(a.name), a.credit ? say.card : say.bank, say.of(i + 1, accounts.length)].join(', ')}>
            <Plastic a={a} width={each} />
          </Tap>
        ))}
      </ScrollView>
      {many ? (
        <View accessible={false} style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
          {accounts.map((a, i) => <View key={a.name} style={{ width: i === at ? 24 : 8, height: 8, borderRadius: radius.full, backgroundColor: i === at ? c.ink : cardMark.off, transitionProperty: ['width', 'backgroundColor'], transitionDuration: 220, transitionTimingFunction: 'ease-out' } as object} />)}
        </View>
      ) : null}
    </View>
  );
}

function Plastic({ a, width }: { a: Account; width: number }) {
  const { lang } = useCopy();
  const say = accountCopy[lang].page;
  // On the web a name is looked up in the whole document, so two cards can't share one.
  const id = `card${useId().replace(/\W/g, '')}`;
  const height = Math.round(width / SHAPE);
  const bank = bankOf(a.name);
  const [from, to] = bankColour[bank] ?? bankColour.other;
  const digits = a.name.match(/ (\d\d)$/)?.[1];
  const line = (left: ReactNode, right: ReactNode) => <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>{left}{right}</View>;
  return (
    <View style={{ width, height, borderRadius: radius.card, backgroundColor: from, boxShadow: `0 8px 24px ${c.shade}` }}>
      <View style={[StyleSheet.absoluteFill, { borderRadius: radius.card, overflow: 'hidden' }]}>
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={from} /><Stop offset="1" stopColor={to} /></LinearGradient>
            <LinearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={cardMark.gold} /><Stop offset="1" stopColor={cardMark.goldDeep} /></LinearGradient>
          </Defs>
          <Rect width={width} height={height} fill={`url(#${id})`} />
          <Circle cx={width * 0.98} cy={-height * 0.2} r={height * 1.02} fill={cardMark.sheen} />
          <Circle cx={width * 1.02} cy={height * 1.1} r={height * 0.7} fill={cardMark.sheen} />
          {a.credit ? (
            <>
              <Rect x={PAD + 4} y={height * 0.36} width={36} height={27} rx={6} fill={`url(#${id}g)`} />
              <Path d={`M${PAD + 4} ${height * 0.36 + 9}h11v9h-11M${PAD + 40} ${height * 0.36 + 9}h-11v9h11M${PAD + 15} ${height * 0.36}v9M${PAD + 29} ${height * 0.36}v9M${PAD + 15} ${height * 0.36 + 27}v-9M${PAD + 29} ${height * 0.36 + 27}v-9`} stroke={cardMark.goldLine} strokeWidth={1} fill="none" />
            </>
          ) : null}
        </Svg>
      </View>
      <View style={{ flex: 1, padding: PAD, paddingHorizontal: PAD + 4, justifyContent: 'space-between' }}>
        {line(<T size="big" w="s" color={cardMark.name} numberOfLines={1} style={{ flexShrink: 1 }}>{bank || accountCopy[lang].bank}</T>, <T size="small" color={cardMark.words}>{a.credit ? say.card : say.bank}</T>)}
        <View>
          {a.amount === undefined ? <T size="big" w="s" color={cardMark.name}>{say.none}</T> : <Amount value={a.amount} size="title" w="s" color={cardMark.name} />}
          {line(<T size="small" color={cardMark.words} style={{ flexShrink: 1 }}>{a.note}</T>, digits ? <T w="m" color={cardMark.name}>{`•• ${digits}`}</T> : null)}
        </View>
      </View>
    </View>
  );
}
