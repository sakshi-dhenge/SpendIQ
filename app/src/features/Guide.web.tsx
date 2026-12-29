import { router, usePathname, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { monthName } from '../core/format.ts';
import { heroCopy } from '../i18n/hero.ts';
import { tourCopy, type StopId } from '../i18n/tour.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { retryChunk } from '../core/retry.ts';
import { useBanner } from '../nudges/banner.ts';
import { world } from '../state/did.ts';
import { now, useNow } from '../state/store.ts';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { OnPage, Panel, Section, T, Tap } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { c, radius } from '../ui/tokens.ts';

/** The live demo's guide: what the app does, each one tap away in the phone. */
type Id = StopId | 'notify' | 'gather';
/** `tab` is one of the four main pages, which are already there. */
type Stop = { id: Id; icon: IconName; href: string; tab?: boolean; at: string[] };

const STOPS: Stop[] = [
  { id: 'before', icon: 'shopping', href: '/shop', at: ['/shop'] },
  { id: 'notify', icon: 'bell', href: '/', tab: true, at: [] },
  { id: 'ask', icon: 'mic', href: '/ask?type=1', at: ['/ask', '/chats'] },
  { id: 'goals', icon: 'wallet', href: '/goal', tab: true, at: ['/goal'] },
  { id: 'calendar', icon: 'calendar', href: '/calendar', tab: true, at: ['/calendar'] },
  { id: 'month', icon: 'play', href: '/recap', at: ['/recap', '/story'] },
  { id: 'gather', icon: 'message', href: '/add', at: ['/add', '/mail'] },
];
/** How long Home stands there before its notification drops in. */
const DROPS = 700;

/** What this visitor has opened. A refresh keeps it, and the next visit starts without it. */
const useTried = create<{ ids: Id[] }>()(persist((): { ids: Id[] } => ({ ids: [] }), { name: 'spendiq-tried', storage: createJSONStorage(() => sessionStorage) }));
const tried = (id: Id) => useTried.setState(({ ids }) => (ids.includes(id) ? { ids } : { ids: [...ids, id] }));

let turn = 0;
let drops: ReturnType<typeof setTimeout> | undefined;
/** The last notification goes when something else is shown. */
const quiet = () => { turn++; clearTimeout(drops); useBanner.setState({ nudge: undefined }); };
/** Takes the phone there from wherever it is. A shop starts from its beginning each time, also when it is open already. */
function show({ id, href, tab }: Stop) {
  tried(id);
  quiet();
  if (href.startsWith('/shop')) {
    const to = `${href}${href.includes('?') ? '&' : '?'}turn=${++turn}` as Href;
    // Closing pages first would send the browser back, and the shop would take that for its own Back.
    return router.canDismiss() || location.pathname === '/shop' ? router.dismissTo(to) : router.push(to);
  }
  if (router.canDismiss()) router.dismissAll();
  if (tab) router.navigate(href as Href); else router.push(href as Href);
  // The one that fits this moment of the month that is open, as the phone would send it.
  if (id === 'notify') {
    const mine = turn;
    drops = setTimeout(() => {
      void retryChunk(() => import('../screens/later.ts')).then(({ nudgeForNow }) => {
        if (turn === mine) useBanner.setState({ nudge: nudgeForNow(world(), now()) });
      }).catch(() => {});
    }, DROPS);
  }
}

const goHome = () => { quiet(); if (router.canDismiss()) router.dismissAll(); router.navigate('/'); };

function useWords(): (id: Id) => { name: string; text: string } {
  const { lang } = useCopy();
  const { stops } = tourCopy[lang](monthName(useNow(), lang));
  return (id) => (id === 'notify' || id === 'gather' ? heroCopy[lang][id] : stops[id]);
}

/** In line with the words above the card. */
const Mark = ({ name, color }: { name: IconName; color?: string }) => <View style={{ alignSelf: 'flex-start' }}><Icon name={name} size={24} color={color} /></View>;

/** Beside the phone. It works both ways: a row moves the phone, and moving around in the phone marks the row that is about it. */
export function Guide({ roomy }: { /** Every row says what it is. Without the height for it, only the one in the phone does. */ roomy: boolean }) {
  const { lang } = useCopy();
  const say = heroCopy[lang];
  const words = useWords();
  const { ids } = useTried();
  const path = usePathname();
  const here = STOPS.find((x) => x.at.includes(path))?.id;
  const [on, setOn] = useState(here);
  useEffect(() => {
    if (here) { setOn(here); tried(here); }
    // Back at Home nothing is being shown any more, but for the notification that drops in there.
    else if (path === '/') setOn((x) => (x === 'notify' ? x : undefined));
  }, [here, path]);
  return (
    <View style={{ gap: 8 }}>
      <OnPage style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T size="small" w="m" color={c.onSky}>{tourCopy[lang]('').tour}</T>
        {/* Wherever a row has taken the phone, one tap brings the app's first page back. The first run has its own way past it. */}
        {path === '/' || path === '/setup' ? null : (
          <Tap onPress={goHome} style={{ minHeight: 44, borderRadius: radius.full, paddingHorizontal: 16, backgroundColor: c.ink, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="home" size={18} color={c.page} /><T size="small" w="s" color={c.page}>{say.home}</T>
          </Tap>
        )}
      </OnPage>
      <Panel>
        {STOPS.map((x, i) => {
          const { name, text } = words(x.id);
          const here = on === x.id;
          const been = !here && ids.includes(x.id);
          return (
            <Row
              key={x.id} first={!i} compact label={`${name}. ${text}${been ? ` ${say.tried}` : ''}`} onPress={() => { setOn(x.id); show(x); }}
              icon={<Mark name={x.icon} color={here ? c.ink : c.sub} />} title={<T w={here ? 's' : 'm'}>{name}</T>} note={roomy || here ? text : undefined}
              right={been ? <Icon name="check" size={16} color={c.sub} /> : undefined} />
          );
        })}
      </Panel>
    </View>
  );
}

/** The same on a phone, where each opens its page. `leaving` is told which it is. */
export function GuideRows({ leaving }: { leaving: (id: Id) => void }) {
  const { lang } = useCopy();
  const words = useWords();
  const { ids } = useTried();
  return (
    <Section>
      {STOPS.map((x, i) => {
        const { name, text } = words(x.id);
        const been = ids.includes(x.id);
        return (
          <Row
            key={x.id} first={!i} icon={<Mark name={x.icon} />} title={name} note={text} label={`${name}. ${text}${been ? ` ${heroCopy[lang].tried}` : ''}`}
            right={been ? <Icon name="check" size={16} color={c.sub} /> : undefined} onPress={() => { leaving(x.id); show(x); }} />
        );
      })}
    </Section>
  );
}

export const LINKS = { android: 'https://sakshi-dhenge.github.io/SpendIQ/#install', code: 'https://github.com/sakshi-dhenge/SpendIQ' } as const;

/** The two places to go from here. */
export function Links({ only }: { /** The page has the other one somewhere better. */ only?: 'code' }) {
  const { lang } = useCopy();
  const say = tourCopy[lang]('');
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 }}>
      {(only ? [only] : (['android', 'code'] as const)).map((x) => (
        <Tap key={x} accessibilityRole="link" onPress={() => void Linking.openURL(LINKS[x])} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <T size="small" w="s">{say[x]}</T><Icon name="next" size={16} />
        </Tap>
      ))}
    </View>
  );
}
