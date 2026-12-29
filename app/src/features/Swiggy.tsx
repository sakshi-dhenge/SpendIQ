import { useState } from 'react';
import { Image, ScrollView, TextInput, View } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { rupees } from '../core/format.ts';
import { billFor, KITCHENS, MENU, type Cart, type Dish } from '../core/order.ts';
import { placesCopy } from '../i18n/places.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { Icon } from '../ui/Icon.tsx';
import { COLUMN, T, Tap, typed } from '../ui/kit.tsx';
import { useLook } from '../ui/useLook.ts';
import { orange, SwiggyLogo } from './SwiggyLogo.tsx';

const light = { ink: '#202126', sub: '#565962', line: '#e4e5e8', green: '#117845', warm: '#fff0e6', paper: '#fff', soft: '#f3f4f6', blue: '#e6f1ff', plate: '#faf4ea', meat: '#af3817' };
const dark = { ink: '#f8f7f6', sub: '#c1c2ca', line: '#44464e', green: '#64dba2', warm: '#34251f', paper: '#1c1d22', soft: '#101114', blue: '#202e43', plate: '#363334', meat: '#ff825d' };
export const useSwiggy = () => useLook() === 'dark' ? dark : light;
export const payBar = '#117845';
const white = '#fff';
const row = { flexDirection: 'row', alignItems: 'center', gap: 8 } as const;
const panel = { padding: 16, borderRadius: 18, gap: 12 } as const;
const centre = { alignItems: 'center', justifyContent: 'center' } as const;
const outlets = [
  { stars: '4.6', mins: 32, price: 650, dish: 'biryani' },
  { stars: '4.4', mins: 24, price: 400, dish: 'dosa' },
] as const;
export const minutes = outlets[0].mins;

export function Plate({ dish, size }: { dish: Dish; size: number }) {
  if (dish === 'biryani' || dish === 'coconut') {
    const rice = dish === 'biryani';
    return (
      <View style={{ width: size, height: size }} pointerEvents="none">
        <Image accessible={false} fadeDuration={0} source={rice ? require('../../assets/recap/magazine/bowl.webp') : require('../../assets/recap/magazine/coco.webp')}
          style={{ position: 'absolute', width: size * 1.28, height: size * (rice ? 1.28 : 1.6), left: -size * 0.015, top: -size * (rice ? 0.085 : 0.06) }} />
      </View>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Ellipse cx={51} cy={57} rx={44} ry={36} fill="#442108" opacity={0.15} />
      <Ellipse cx={49} cy={52} rx={45} ry={36} fill="#fff" />
      <Ellipse cx={49} cy={52} rx={39} ry={31} fill={dish === 'dosa' ? '#64843a' : '#f6e3d3'} />
      {dish === 'dosa' ? <>
        <Path d="M11 49 77 27Q93 34 86 46L24 72Z" fill="#f8ca6e" />
        <Path d="M11 49 77 27Q91 38 83 41L21 66Z" fill="#d68126" />
        <Path d="M12 48Q29 51 25 72Q9 66 12 48Z" fill="#963e12" stroke="#ffd477" strokeWidth="3" />
        <Path d="m29 48 44-15m-34 18 35-13" stroke="#ffdd8b" strokeWidth="2" strokeLinecap="round" />
        {[58, 77].map((x, i) => <Circle key={x} cx={x} cy={69 - i * 9} r={9} fill={i ? '#c55513' : '#f6e9bc'} stroke="#fff" strokeWidth="2" />)}
      </> : <>
        <Path d="M16 42 53 28 83 42 80 63 45 78 18 64Z" fill="#592512" />
        <Path d="M45 57 83 42 80 63 45 78Z" fill="#351313" />
        <Path d="M16 42 53 27 83 42 45 58Z" fill="#88401f" />
        <Path d="m24 45 35-14m-26 18 35-14M42 53l34-14" stroke="#38110e" strokeWidth="3" strokeLinecap="round" />
        {[32, 51, 65, 44].map((x, i) => <Circle key={x} cx={x} cy={[41, 35, 41, 48][i]} r={3} fill="#f4bc70" />)}
      </>}
    </Svg>
  );
}

function Rating({ index }: { index: number }) {
  const { sub, green } = useSwiggy();
  const { copy } = useCopy();
  const { stars, mins, price } = outlets[index];
  return (
    <View style={{ ...row, flexWrap: 'wrap', gap: 6 }}>
      <T size="small" w="s" color={green}>★ {stars}</T>
      <T size="small" w="m" color={sub}>{copy.shop.info(mins, price)}</T>
    </View>
  );
}

export function SwiggyHome({ visit }: { visit: (index: number, dish?: Dish) => void }) {
  const { ink, sub, line, paper, warm, blue, plate } = useSwiggy();
  const { lang, copy } = useCopy();
  const s = copy.shop;
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState(false);
  const match = (text: string) => text.toLowerCase().includes(search.trim().toLowerCase());
  const dishes = MENU.filter(({ id }) => match(s.menu[id]) || match(s.types[id]));
  const found = (i: number) => dishes.find(({ id }) => KITCHENS[i].includes(id))?.id;
  const near = outlets.map((_, i) => i).filter((i) => match(s.outlets[i]) || found(i));
  return (
    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, gap: 16 }}>
      <View style={{ ...row, backgroundColor: paper, borderColor: line, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, boxShadow: '0 3px 10px rgba(32,24,16,.06)' }}>
        <Icon name="search" size={20} color={sub} />
        <TextInput value={search} onChangeText={setSearch} accessibilityLabel={s.search} placeholder={s.search} placeholderTextColor={sub} style={{ ...typed(lang, 'small'), color: ink, flex: 1, minHeight: 46 }} />
        {search ? <Tap accessibilityLabel={copy.close} onPress={() => setSearch('')} style={{ ...centre, width: 44, height: 44 }}><Icon name="close" color={ink} /></Tap> : null}
      </View>
      {!search ? <>
        <View style={{ ...row, gap: 12 }}>
          <Tap onPress={() => visit(0)} style={{ flex: 1, height: 108, padding: 14, borderRadius: 20, backgroundColor: warm, overflow: 'hidden' }}>
            <View style={{ position: 'absolute', bottom: -14, right: -10 }}><Plate dish="biryani" size={108} /></View>
            <T w="s" size="big" color={ink}>{s.food}</T>
            <View style={{ ...centre, marginTop: 10, width: 26, height: 26, borderRadius: 13, backgroundColor: orange }}><Icon name="next" color={white} size={16} /></View>
          </Tap>
          <Tap onPress={() => setNotice(!notice)} accessibilityState={{ expanded: notice }} style={{ flex: 1, height: 108, padding: 14, borderRadius: 20, backgroundColor: blue, overflow: 'hidden' }}>
            <View style={{ position: 'absolute', bottom: -7, right: -12 }}><Plate dish="coconut" size={92} /></View>
            <T w="s" size="big" color={ink}>Instamart</T>
            <T size="tiny" color={sub}>{s.groceries}</T>
          </Tap>
        </View>
        {notice ? <T size="small" color={sub} accessibilityLiveRegion="polite">{s.onlyFood}</T> : null}
      </> : null}
      {dishes.length ? <View style={{ gap: 10 }}>
        <T size="big" w="s" color={ink}>{s.mind}</T>
        <View style={{ ...row, alignItems: 'flex-start' }}>
          {dishes.map(({ id }) => (
            <Tap key={id} onPress={() => visit(id === 'dosa' ? 1 : 0, id)} style={{ alignItems: 'center', flex: 1, gap: 6 }}>
              <View style={{ ...centre, backgroundColor: plate, borderRadius: 36, overflow: 'hidden', width: 66, height: 66 }}><Plate dish={id} size={64} /></View>
              <T size="small" w="m" color={sub}>{s.types[id]}</T>
            </Tap>
          ))}
        </View>
      </View> : null}
      <View style={{ gap: 12 }}>
        <T size="big" w="s" color={ink}>{near.length ? s.near : s.empty}</T>
        {near.map((i) => (
          <Tap key={i} onPress={() => visit(i, search ? found(i) : undefined)} style={{ ...row, gap: 14 }}>
            <View style={{ ...centre, width: 104, height: 92, borderRadius: 18, backgroundColor: i ? '#ead0a0' : '#783720', overflow: 'hidden' }}><Plate size={112} dish={outlets[i].dish} /></View>
            <View style={{ flex: 1, gap: 4 }}>
              <T w="s" size="big" color={ink}>{s.outlets[i]}</T>
              <Rating index={i} />
              <T size="small" color={sub}>{s.menu[outlets[i].dish]}</T>
            </View>
          </Tap>
        ))}
      </View>
    </ScrollView>
  );
}

type Selection = { cart: Cart; change: (dish: Dish, by: number) => void };

function Quantity({ id, cart, change }: Selection & { id: Dish }) {
  const { line, paper, green } = useSwiggy();
  const { lang, copy } = useCopy();
  const s = copy.shop;
  const n = cart[id] ?? 0;
  const add = `${s.add}, ${s.menu[id]}`;
  const button = { ...centre, height: 44, width: 44 };
  return (
    <View style={{ ...row, gap: 0, justifyContent: 'center', borderRadius: 12, backgroundColor: paper, borderColor: line, borderWidth: 1, boxShadow: '0 2px 6px rgba(0,0,0,.06)' }}>
      {n ? <>
        <Tap accessibilityLabel={placesCopy[lang].shop.remove(s.menu[id])} style={button} onPress={() => change(id, -1)}><T w="s" size="big" color={green}>−</T></Tap>
        <T w="s" color={green} accessibilityLiveRegion="polite" style={{ minWidth: 24, textAlign: 'center' }}>{n}</T>
        <Tap accessibilityLabel={add} style={button} onPress={() => change(id, 1)}><Icon name="add" color={green} size={17} /></Tap>
      </> : <Tap accessibilityLabel={add} style={{ ...button, width: 100 }} onPress={() => change(id, 1)}><T w="s" color={green}>{s.add}</T></Tap>}
    </View>
  );
}

export function Restaurant({ index, first, ...selection }: Selection & { index: number; first?: Dish }) {
  const { ink, line, green, warm, meat } = useSwiggy();
  const { copy: { shop: s } } = useCopy();
  const menu = MENU.filter(({ id }) => KITCHENS[index].includes(id)).sort((a, b) => Number(b.id === first) - Number(a.id === first));
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, gap: 16 }}>
      <T w="s" size="big" color={ink}>{s.recommended}</T>
      {menu.map(({ id, price }) => (
        <View key={id} style={{ ...row, paddingBottom: 16, borderBottomWidth: 1, borderColor: line }}>
          <View style={{ flex: 1, gap: 6 }}>
            <View style={{ ...centre, width: 16, height: 16, borderWidth: 1, borderColor: id === 'biryani' ? meat : green, borderRadius: 4 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: id === 'biryani' ? meat : green }} />
            </View>
            <T w="s" size="big" color={ink}>{s.menu[id]}</T>
            <T w="m" color={ink}>{rupees(price)}</T>
          </View>
          <View style={{ alignItems: 'center' }}>
            <View style={{ ...centre, width: 128, height: 108, borderRadius: 16, overflow: 'hidden', backgroundColor: warm }}><Plate dish={id} size={118} /></View>
            <View style={{ marginTop: -20 }}><Quantity id={id} {...selection} /></View>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

export function Checkout({ cart, change, bill }: Selection & { bill: ReturnType<typeof billFor> }) {
  const { ink, sub, line, paper, soft } = useSwiggy();
  const { lang, copy } = useCopy();
  const s = copy.shop;
  const p = placesCopy[lang].shop;
  return (
    <ScrollView showsVerticalScrollIndicator={false} style={{ backgroundColor: soft }} contentContainerStyle={{ gap: 12, padding: 12 }}>
      <View style={{ ...panel, backgroundColor: paper }}>
        {MENU.filter(({ id }) => cart[id]).map(({ id, price }) => (
          <View key={id} style={row}>
            <T w="m" color={ink} style={{ flex: 1 }}>{s.menu[id]}</T>
            <Quantity id={id} cart={cart} change={change} />
            <T w="m" size="small" color={ink} style={COLUMN}>{rupees(price * cart[id]!)}</T>
          </View>
        ))}
      </View>
      <View style={{ ...panel, backgroundColor: paper }}>
        <T size="big" w="s" color={ink}>{p.bill}</T>
        {(['items', 'delivery', 'platform', 'gst', 'total'] as const).map((key) => {
          const total = key === 'total';
          return (
            <View key={key} style={{ ...row, justifyContent: 'space-between', ...(total && { borderTopWidth: 1, borderColor: line, paddingTop: 12 }) }}>
              <T color={total ? ink : sub} w={total ? 's' : 'r'} size={total ? 'body' : 'small'}>{total ? p.toPay : p[key]}</T>
              <T color={ink} w={total ? 's' : 'm'} size={total ? 'body' : 'small'} style={COLUMN}>{rupees(bill[key])}</T>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

/** Home has the shop's own name on it. A restaurant and its cart have the restaurant's, with one way back. */
export function ShopHeader({ back, leave, place, eta }: { back?: () => void; leave: () => void; place?: number; /** The cart says when it comes, and the menu what others think of it. */ eta?: boolean }) {
  const { ink, sub, warm } = useSwiggy();
  const { copy } = useCopy();
  const end = { ...centre, width: 44, height: 44 };
  return (
    <View style={{ ...row, gap: 4, minHeight: 60, paddingLeft: back ? 6 : 16, paddingRight: 6, paddingBottom: 8, backgroundColor: warm }}>
      {back ? <Tap accessibilityLabel={copy.back} onPress={back} style={end}><Icon name="back" color={ink} /></Tap> : <View style={{ marginRight: 8 }}><SwiggyLogo height={30} /></View>}
      {place === undefined ? (
        <View style={{ flex: 1 }}>
          <View style={{ ...row, gap: 4 }}><Icon name="pin" color={orange} size={16} /><T w="s" color={ink}>{copy.shop.home}</T></View>
          <T size="tiny" color={sub}>{copy.shop.address}</T>
        </View>
      ) : (
        <View style={{ flex: 1, gap: 2 }}>
          <T w="s" size="big" color={ink} numberOfLines={1}>{copy.shop.outlets[place]}</T>
          {eta ? <T size="small" color={sub}>{copy.shop.arrives(outlets[place].mins)}</T> : <Rating index={place} />}
        </View>
      )}
      <Tap accessibilityLabel={copy.shop.leave} onPress={leave} style={end}><Icon name="close" color={ink} /></Tap>
    </View>
  );
}
