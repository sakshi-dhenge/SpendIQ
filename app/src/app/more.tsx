import { router, type Href } from 'expo-router';
import { View } from 'react-native';
import { learn } from '../brain/traits.ts';
import { monthlyTotal, running } from '../core/repeats.ts';
import type { Lang } from '../core/types.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useRepeatChoices } from '../state/repeats.ts';
import { useNow, useStore } from '../state/store.ts';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { NudgeSettings } from '../features/NudgeSettings.tsx';
import { Screen } from '../ui/Screen.tsx';
import { Badge, Card, T, Tap } from '../ui/kit.tsx';
import { c, radius } from '../ui/tokens.ts';

const LANGS: [Lang, string][] = [['en-IN', 'English'], ['hi-IN', 'हिन्दी'], ['mr-IN', 'मराठी']];

export default function More() {
  const s = useStore();
  const { lang, copy } = useCopy();
  const say = copy.more;
  const t = useNow();
  const traits = learn(s.spends, s.skips, s.categories, lang).filter((x) => !s.forgotten.includes(x.id));
  const choices = useRepeatChoices((x) => x.choices);
  const due = running(s.spends, t, choices);
  const rows: { href: Href; icon: IconName; title: string; note: string }[] = [
    { href: '/add', icon: 'upload', ...say.add },
    { href: '/repeats', icon: 'repeat', title: say.repeats, note: due.length ? say.repeatsFound(due.length, monthlyTotal(due)) : say.repeatsNone },
    { href: '/groceries', icon: 'groceries', ...say.groceries },
    { href: '/wishlist', icon: 'clock', title: say.wishlist, note: s.wishes.length ? say.wishes(s.wishes.length) : say.wishesNone },
    { href: '/shop', icon: 'food', ...say.bubble },
    { href: { pathname: '/setup', params: { step: '5' } }, icon: 'phone', ...say.permissions },
    { href: { pathname: '/setup', params: { step: '2' } }, icon: 'target', ...say.numbers },
  ];
  return (
    <Screen title={say.title}>
      <Card style={{ padding: 16, gap: 4 }}>
        <T w="s" size="big">{say.learned}</T>
        <T size="small" color={c.sub}>{say.learnedNote}</T>
        {traits.map((x) => (
          <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderColor: c.line, paddingTop: 12, marginTop: 10 }}>
            <View style={{ flex: 1 }}><T w="m">{x.title}</T><T size="small" color={c.sub}>{x.evidence}</T></View>
            <Tap accessibilityLabel={say.remove(x.title)} onPress={() => s.forget(x.id)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={18} color={c.sub} /></Tap>
          </View>
        ))}
        {!traits.length ? <T color={c.sub} style={{ marginTop: 10 }}>{say.learnedNone}</T> : null}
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
        <T w="s">{say.language}</T>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {LANGS.map(([id, name]) => {
            const on = s.profile.lang === id;
            return <Tap key={id} accessibilityState={{ selected: on }} onPress={() => s.setProfile({ lang: id })} style={{ flex: 1, minHeight: 46, borderRadius: radius.button - 2, backgroundColor: on ? c.ink : c.page, alignItems: 'center', justifyContent: 'center' }}><T w="s" color={on ? '#fff' : c.ink}>{name}</T></Tap>;
          })}
        </View>
      </Card>
      {s.demo ? <Tap onPress={() => s.resetDemo()} style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center' }}><T w="s" color={c.sub}>{say.reset}</T></Tap> : null}
    </Screen>
  );
}
