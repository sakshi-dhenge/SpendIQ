import { router, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { current } from '../../core/about.ts';
import { monthlyTotal, running } from '../../core/repeats.ts';
import type { Lang } from '../../core/types.ts';
import { useNudgeSettings } from '../../features/NudgeSettings.tsx';
import { Fold } from '../../features/start/Fold.tsx';
import { comeBack, useVisiting, visitSample } from '../../features/start/visit.ts';
import { usePinWidget } from '../../guard/usePinWidget.ts';
import { factLine } from '../../i18n/about.ts';
import { jobsCopy } from '../../i18n/jobs.ts';
import { knowCopy } from '../../i18n/know.ts';
import { placesCopy } from '../../i18n/places.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { widgetCopy } from '../../i18n/widget.ts';
import { useAbout } from '../../state/about.ts';
import { useJobs } from '../../state/jobs.ts';
import { useRepeatChoices } from '../../state/repeats.ts';
import { useNow, useStore } from '../../state/store.ts';
import { Icon, type IconName } from '../../ui/Icon.tsx';
import { Screen } from '../../ui/Screen.tsx';
import { Badge, Button, Card, T, Tap, Toggle, useReducedMotion } from '../../ui/kit.tsx';
import { c, radius } from '../../ui/tokens.ts';

const LANGS: [Lang, string][] = [['en-IN', 'English'], ['hi-IN', 'हिन्दी'], ['mr-IN', 'मराठी']];

type Line = { icon: IconName; title: string; note: string; onPress?: () => void; right?: ReactNode };

function Row({ icon, title, note, onPress, right, top }: Line & { top: boolean }) {
  return (
    <Tap disabled={!onPress} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 10, borderTopWidth: top ? 0 : 1, borderColor: c.line }}>
      <Badge icon={icon} />
      <View style={{ flex: 1 }}><T w="m">{title}</T><T size="small" color={c.sub}>{note}</T></View>
      {right === undefined ? <Icon name="next" size={18} color={c.sub} /> : right}
    </Tap>
  );
}

const Group = ({ title, rows }: { title: string; rows: Line[] }) => (
  <View style={{ gap: 8, paddingTop: 6 }}>
    <T color={c.sub} accessibilityRole="header" style={{ fontSize: 14, paddingHorizontal: 6 }}>{title}</T>
    <Card style={{ paddingHorizontal: 16 }}>{rows.map((r, i) => <Row key={r.title} {...r} top={!i} />)}</Card>
  </View>
);

export default function More() {
  const s = useStore();
  const { lang, copy } = useCopy();
  const pin = usePinWidget('check');
  const say = copy.more;
  const p = placesCopy[lang].more;
  const know = knowCopy[lang];
  const t = useNow();
  const still = useReducedMotion();
  const facts = current(useAbout((x) => x.book), t);
  const noticed = facts.find((f) => f.from === 'noticed');
  const choices = useRepeatChoices((x) => x.choices);
  const jobs = useJobs();
  const waiting = s.wishes.length + jobs.watches.length;
  const due = running(s.spends, t, choices);
  const nudges = useNudgeSettings();
  const visiting = useVisiting();
  const [tools, setTools] = useState(false);
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const go = (href: Href) => () => router.push(href);

  const visit = () => visitSample().then(() => router.replace('/'), () => { setAsking(false); setFailed(true); });
  const back = () => void comeBack().then((ok) => ok && router.replace('/'));

  return (
    <Screen tab title={say.title}>
      {visiting ? (
        <Card style={{ padding: 16, gap: 12 }}>
          <T>{p.visiting}</T>
          <Button label={p.back} onPress={back} />
        </Card>
      ) : null}

      <Tap onPress={go('/about')}>
        <Card style={{ paddingHorizontal: 16, paddingVertical: 16, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Badge icon="layers" />
            <View style={{ flex: 1 }}><T w="s" size="big">{know.title}</T><T size="small" color={c.sub}>{know.count(facts.length)}</T></View>
            <Icon name="next" size={18} color={c.sub} />
          </View>
          {noticed ? (
            <View style={{ borderTopWidth: 1, borderColor: c.line, paddingTop: 12, gap: 2 }}>
              <T size="small" color={c.sub}>{know.noticed}</T>
              <T w="m">{factLine(noticed, lang, s.categories)}</T>
            </View>
          ) : null}
        </Card>
      </Tap>

      <Group title={p.month} rows={[
        { icon: 'upload', ...say.add, onPress: go('/add') },
        { icon: 'repeat', title: say.repeats, note: due.length ? say.repeatsFound(due.length, monthlyTotal(due)) : say.repeatsNone, onPress: go('/repeats') },
        { icon: 'groceries', title: jobsCopy[lang].page.title, note: waiting ? say.wishes(waiting) : jobsCopy[lang].page.does, onPress: go('/helper') },
      ]} />

      <Group title={p.how} rows={[
        { icon: 'target', ...p.pay, onPress: go('/setup?step=2') },
        ...(pin ? [{ icon: 'home' as const, ...widgetCopy[lang].pin, onPress: pin }] : []),
        { icon: 'phone', ...say.permissions, onPress: go('/setup?step=5') },
      ]} />
      <Card style={{ paddingHorizontal: 16 }}>
        <Tap accessibilityRole="switch" accessibilityLabel={nudges.title} accessibilityState={{ checked: nudges.on }} aria-checked={nudges.on} onPress={nudges.toggle} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 10 }}>
          <Badge icon="message" />
          <View style={{ flex: 1 }}><T w="m">{nudges.title}</T><T size="small" color={c.sub}>{nudges.note}</T></View>
          <Toggle on={nudges.on} />
        </Tap>
        <View style={{ borderTopWidth: 1, borderColor: c.line, paddingVertical: 14, gap: 10 }}>
          <T w="m">{say.language}</T>
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 6 }}>
            {LANGS.map(([id, name]) => {
              const on = s.profile.lang === id;
              return <Tap key={id} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => s.setProfile({ lang: id })} style={{ flex: 1, minHeight: 46, borderRadius: radius.button - 2, backgroundColor: on ? c.ink : c.page, alignItems: 'center', justifyContent: 'center' }}><T w="s" color={on ? '#fff' : c.ink}>{name}</T></Tap>;
            })}
          </View>
        </View>
      </Card>

      {/* The sample tools are for looking around, so they wait behind one row. */}
      <Card style={{ paddingHorizontal: 16 }}>
        <Tap accessibilityState={{ expanded: tools }} onPress={() => { setTools(!tools); setAsking(false); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 10 }}>
          <Badge icon="food" />
          <View style={{ flex: 1 }}><T w="m">{p.tryOut.title}</T><T size="small" color={c.sub}>{p.tryOut.note}</T></View>
          <View style={{ transform: [{ rotate: tools ? '-90deg' : '90deg' }] }}><Icon name="next" size={16} color={c.sub} /></View>
        </Tap>
        <Fold open={tools} still={still}>
          <Row top={false} icon="layers" {...say.bubble} onPress={go('/shop')} />
          {nudges.preview ? <Row top={false} icon="clock" title={nudges.preview.title} note={nudges.preview.note} onPress={nudges.preview.ready ? nudges.preview.show : undefined} right={nudges.preview.ready ? undefined : null} /> : null}
          {s.demo ? (
            <Tap onPress={() => s.resetDemo()} style={{ minHeight: 52, borderTopWidth: 1, borderColor: c.line, justifyContent: 'center' }}><T w="m">{say.reset}</T></Tap>
          ) : asking ? (
            <View accessibilityLiveRegion="polite" style={{ borderTopWidth: 1, borderColor: c.line, paddingVertical: 16, gap: 12 }}>
              <View style={{ gap: 4 }}><T w="s">{p.putAside}</T><T color={c.sub}>{p.putAsideNote}</T></View>
              <View style={{ gap: 8 }}>
                <Button label={p.go} onPress={() => void visit()} />
                <Button kind="soft" label={p.stay} onPress={() => setAsking(false)} />
              </View>
            </View>
          ) : (
            <Row top={false} icon="calendar" {...p.sample} onPress={() => { setFailed(false); setAsking(true); }} />
          )}
          {failed ? <T size="small" color={c.low} style={{ paddingBottom: 14 }}>{p.failed}</T> : null}
        </Fold>
      </Card>

      {s.demo && !visiting ? <Button label={say.ownMoney} onPress={() => { s.leaveDemo(); router.replace('/setup'); }} /> : null}
    </Screen>
  );
}
