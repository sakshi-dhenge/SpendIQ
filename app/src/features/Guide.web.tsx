import { router, useGlobalSearchParams, usePathname, type Href } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Linking, View } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { monthName } from '../core/format.ts';
import { heroCopy } from '../i18n/hero.ts';
import { tourCopy, type StopId } from '../i18n/tour.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useNow } from '../state/store.ts';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { Panel, Section, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { OPENS } from '../ui/reveal.ts';
import { Row } from '../ui/Row.tsx';
import { c, PAD } from '../ui/tokens.ts';
import { Turn, Unfold } from '../ui/Unfold.tsx';

/** The live demo's guide: four things to try, each one tap away in the phone, and the rest behind one line. */
type Id = StopId | 'after';
/** `tab` is one of the four main pages, which are already there. */
type Stop = { id: Id; icon?: IconName; href: string; tab?: boolean; at: string[] };

const HERO: Stop[] = [
  { id: 'before', icon: 'food', href: '/shop', at: ['/shop'] },
  { id: 'after', icon: 'bell', href: '/shop?show=upi', at: [] },
  { id: 'ask', icon: 'mic', href: '/ask?type=1', at: ['/ask', '/chats'] },
  { id: 'goals', icon: 'wallet', href: '/goal', tab: true, at: ['/goal'] },
];
const MORE: Stop[] = [
  { id: 'calendar', href: '/calendar', tab: true, at: ['/calendar'] },
  { id: 'month', href: '/recap', at: ['/recap', '/story'] },
  { id: 'home', href: '/', tab: true, at: ['/'] },
  { id: 'sees', href: '/sees', at: ['/sees'] },
];
const ALL = [...HERO, ...MORE];

/** What this visitor has opened. A refresh keeps it, and the next visit starts without it. */
const useTried = create<{ ids: Id[] }>()(persist((): { ids: Id[] } => ({ ids: [] }), { name: 'spendiq-tried', storage: createJSONStorage(() => sessionStorage) }));
const tried = (id: Id) => useTried.setState(({ ids }) => (ids.includes(id) ? { ids } : { ids: [...ids, id] }));

let turn = 0;
/** Takes the phone there from wherever it is. A shop starts from its beginning each time, also when it is open already. */
function show({ id, href, tab }: Stop) {
  tried(id);
  if (href.startsWith('/shop')) {
    const to = `${href}${href.includes('?') ? '&' : '?'}turn=${++turn}` as Href;
    // Closing pages first would send the browser back, and the shop would take that for its own Back.
    return router.canDismiss() || location.pathname === '/shop' ? router.dismissTo(to) : router.push(to);
  }
  if (router.canDismiss()) router.dismissAll();
  if (tab) router.navigate(href as Href); else router.push(href as Href);
}

function useWords(): (id: Id) => { name: string; text: string } {
  const { lang } = useCopy();
  const { stops } = tourCopy[lang](monthName(useNow(), lang));
  return (id) => (id === 'after' ? heroCopy[lang].after : stops[id]);
}

/** In line with the words above the card. */
const Mark = ({ name, color }: { name: IconName; color?: string }) => <View style={{ alignSelf: 'flex-start' }}><Icon name={name} size={24} color={color} /></View>;

/** Beside the phone. It works both ways: a row moves the phone, and moving around in the phone opens the row that explains where they are. */
export function Guide({ compact }: { compact?: boolean }) {
  const { lang } = useCopy();
  const say = heroCopy[lang];
  const words = useWords();
  const { ids } = useTried();
  const path = usePathname();
  const upi = useGlobalSearchParams<{ show?: string }>().show === 'upi';
  const here: Id | undefined = path === '/shop' && upi ? 'after' : ALL.find((x) => x.at.includes(path))?.id;
  const [on, setOn] = useState(here);
  const [more, setMore] = useState(false);
  useEffect(() => { if (here) { setOn(here); tried(here); } }, [here]);
  const still = useReducedMotion();
  const rest = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (!more) return;
    const id = setTimeout(() => (rest.current as unknown as HTMLElement | null)?.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }), still ? 0 : OPENS + 40);
    return () => clearTimeout(id);
  }, [more, still]);
  const row = (x: Stop, i: number) => {
    const { name, text } = words(x.id);
    const now = on === x.id;
    const been = !!x.icon && !now && ids.includes(x.id);
    return (
      <Row
        key={x.id} first={!i} compact={compact || !x.icon} open={now} onPress={() => { setOn(x.id); show(x); }}
        icon={x.icon ? <Mark name={x.icon} color={now ? c.ink : c.sub} /> : undefined}
        title={<T w={now ? 's' : 'm'}>{name}</T>} label={been ? `${name}. ${say.tried}` : name}
        right={been ? <Icon name="check" size={16} color={c.sub} /> : undefined}>
        <T color={c.sub}>{text}</T>
      </Row>
    );
  };
  return (
    <View style={{ gap: 4 }}>
      <Section label={tourCopy[lang]('').tour}>{HERO.map(row)}</Section>
      <View ref={rest}>
        <Tap aria-expanded={more} accessibilityState={{ expanded: more }} onPress={() => setMore(!more)} style={{ alignSelf: 'flex-start', minHeight: 44, paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <T size="small" w="m">{say.more}</T><Turn open={more} />
        </Tap>
        <Unfold open={more}><Panel>{MORE.map(row)}</Panel></Unfold>
      </View>
    </View>
  );
}

/** On a phone the first of them is the page's one button, so the other three are its rows. `leaving` is told which it is. */
export function GuideRows({ leaving }: { leaving: (id: Id) => void }) {
  const { lang } = useCopy();
  const words = useWords();
  const { ids } = useTried();
  return (
    <Section>
      {HERO.slice(1).map((x, i) => {
        const { name } = words(x.id);
        const been = ids.includes(x.id);
        return (
          <Row
            key={x.id} first={!i} icon={<Mark name={x.icon!} />} title={name} label={been ? `${name}. ${heroCopy[lang].tried}` : name}
            right={been ? <Icon name="check" size={16} color={c.sub} /> : undefined} onPress={() => { leaving(x.id); show(x); }} />
        );
      })}
    </Section>
  );
}

const LINKS = { android: 'https://sakshi-dhenge.github.io/SpendIQ/', code: 'https://github.com/sakshi-dhenge/SpendIQ' } as const;

/** The two places to go from here. */
export function Links() {
  const { lang } = useCopy();
  const say = tourCopy[lang]('');
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 }}>
      {(['android', 'code'] as const).map((x) => (
        <Tap key={x} accessibilityRole="link" onPress={() => void Linking.openURL(LINKS[x])} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <T size="small" w="s">{say[x]}</T><Icon name="next" size={16} />
        </Tap>
      ))}
    </View>
  );
}
