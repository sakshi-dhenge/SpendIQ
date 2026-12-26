import { router, type Href } from 'expo-router';
import { View } from 'react-native';
import { upcoming } from '../brain/now.ts';
import { learn } from '../brain/traits.ts';
import { rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';
import { useNow, useStore } from '../state/store.ts';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { NudgeSettings } from '../features/NudgeSettings.tsx';
import { Screen } from '../ui/Screen.tsx';
import { Badge, Card, T, Tap } from '../ui/kit.tsx';
import { c, radius } from '../ui/tokens.ts';

const LANGS: [Lang, string][] = [['en-IN', 'English'], ['hi-IN', 'हिन्दी'], ['mr-IN', 'मराठी']];

export default function More() {
  const s = useStore();
  const t = useNow();
  const traits = learn(s.spends, s.skips, s.categories).filter((x) => !s.forgotten.includes(x.id));
  const due = upcoming(s.spends, t);
  const rows: { href: Href; icon: IconName; title: string; note: string }[] = [
    { href: '/add', icon: 'upload', title: 'Add spending', note: 'Statements, screenshots, receipts' },
    { href: '/repeats', icon: 'repeat', title: 'Repeat charges', note: due.length ? `${due.length} found, ${rupees(due.reduce((n, u) => n + u.amount, 0))} a month` : 'None found yet' },
    { href: '/groceries', icon: 'groceries', title: 'Compare groceries', note: 'The same basket at three sample shops' },
    { href: '/wishlist', icon: 'clock', title: 'Wishlist', note: s.wishes.length ? `${s.wishes.length} waiting` : 'Things you chose to wait on' },
    { href: '/shop', icon: 'food', title: 'See the bubble at work', note: 'Try it on a pretend food app' },
    { href: { pathname: '/setup', params: { step: '5' } }, icon: 'phone', title: 'Bubble and permissions', note: 'Apps to watch and what I can see' },
    { href: { pathname: '/setup', params: { step: '2' } }, icon: 'target', title: 'Pay, limits and goal', note: 'Change the numbers I work from' },
  ];
  return (
    <Screen title="More">
      <Card style={{ padding: 16, gap: 4 }}>
        <T w="s" size="big">What I’ve learned about you</T>
        <T size="small" color={c.sub}>Worked out on this phone. Remove anything that isn’t you.</T>
        {traits.map((x) => (
          <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderColor: c.line, paddingTop: 12, marginTop: 10 }}>
            <View style={{ flex: 1 }}><T w="m">{x.title}</T><T size="small" color={c.sub}>{x.evidence}</T></View>
            <Tap accessibilityLabel={`Remove: ${x.title}`} onPress={() => s.forget(x.id)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={18} color={c.sub} /></Tap>
          </View>
        ))}
        {!traits.length ? <T color={c.sub} style={{ marginTop: 10 }}>Nothing yet. A week or two of spends is enough to start.</T> : null}
      </Card>
      <Card style={{ paddingHorizontal: 16 }}>
        {rows.map((r, i) => (
          <Tap key={r.title} onPress={() => router.push(r.href)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
            <Badge icon={r.icon} />
            <View style={{ flex: 1 }}><T w="m">{r.title}</T><T size="small" color={c.sub}>{r.note}</T></View>
            <Icon name="next" size={18} color={c.sub} />
          </Tap>
        ))}
      </Card>
      <NudgeSettings />
      <Card style={{ padding: 16, gap: 12 }}>
        <T w="s">The coach speaks</T>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {LANGS.map(([id, name]) => {
            const on = s.profile.lang === id;
            return <Tap key={id} accessibilityState={{ selected: on }} onPress={() => s.setProfile({ lang: id })} style={{ flex: 1, minHeight: 46, borderRadius: radius.button - 2, backgroundColor: on ? c.ink : c.page, alignItems: 'center', justifyContent: 'center' }}><T w="s" color={on ? '#fff' : c.ink}>{name}</T></Tap>;
          })}
        </View>
      </Card>
      {s.demo ? <Tap onPress={() => s.resetDemo()} style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center' }}><T w="s" color={c.sub}>Reset the sample month</T></Tap> : null}
    </Screen>
  );
}
