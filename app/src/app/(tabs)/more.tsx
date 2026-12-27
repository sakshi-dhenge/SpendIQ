import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { current } from '../../core/about.ts';
import { monthlyTotal, running } from '../../core/repeats.ts';
import type { Lang } from '../../core/types.ts';
import { useNudgeSettings } from '../../features/NudgeSettings.tsx';
import { OpenRow, Quiet } from '../../features/Open.tsx';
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
import { Screen } from '../../ui/Screen.tsx';
import { Button, feedback, Row, Section, T, Tap, useReducedMotion } from '../../ui/kit.tsx';
import { c } from '../../ui/tokens.ts';

const LANGS: [Lang, string][] = [['en-IN', 'English'], ['hi-IN', 'हिन्दी'], ['mr-IN', 'मराठी']];
const INSET = 3;

/** One of a few, all in view. The white thumb slides to the one that is chosen. */
function Segments<V extends string>({ options, value, onPick }: { options: [V, string][]; value: V; onPick: (v: V) => void }) {
  const still = useReducedMotion();
  const [width, setWidth] = useState(0);
  const at = Math.max(0, options.findIndex(([v]) => v === value));
  const x = useSharedValue(at);
  useEffect(() => { x.value = still ? at : withSpring(at, { damping: 26, stiffness: 320, mass: 0.8 }); }, [at, still, x]);
  const each = (width - INSET * 2) / options.length;
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * each }] }), [each]);
  return (
    <View accessibilityRole="radiogroup" onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: 50, borderRadius: 17, backgroundColor: c.card, padding: INSET, flexDirection: 'row' }}>
      {width ? <Animated.View style={[{ position: 'absolute', top: INSET, left: INSET, width: each, height: 44, borderRadius: 14, backgroundColor: c.page, boxShadow: '0 1px 3px rgba(20,22,28,.12), 0 0 0 0.5px rgba(20,22,28,.05)' }, thumb]} /> : null}
      {options.map(([v, name]) => {
        const on = v === value;
        return (
          <Tap key={v} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => { if (!on) feedback('tick'); onPick(v); }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <T w={on ? 's' : 'm'} color={on ? c.ink : c.sub} style={{ fontSize: 15, lineHeight: 20 }}>{name}</T>
          </Tap>
        );
      })}
    </View>
  );
}

export default function More() {
  const s = useStore();
  const { lang, copy } = useCopy();
  const pin = usePinWidget('check');
  const say = copy.more;
  const p = placesCopy[lang].more;
  const know = knowCopy[lang];
  const t = useNow();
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
        <View style={{ gap: 14, paddingTop: 4, paddingBottom: 8 }}>
          <T color={c.sub}>{p.visiting}</T>
          <Button label={p.back} onPress={back} />
        </View>
      ) : null}

      {/* What it has learned is the part no other app has, so it leads, with the latest thing it noticed. */}
      <View style={{ paddingTop: 4 }}>
        <Row
          first icon="user" onPress={go('/about')}
          title={<T size="big" w="s">{know.title}</T>}
          note={<T size="small" color={c.sub} numberOfLines={2}>{noticed ? factLine(noticed, lang, s.categories) : know.count(facts.length)}</T>} />
      </View>

      <Section label={p.month}>
        <Row first icon="upload" {...say.add} onPress={go('/add')} />
        <Row icon="repeat" title={say.repeats} note={due.length ? say.repeatsFound(due.length, monthlyTotal(due)) : say.repeatsNone} onPress={go('/repeats')} />
        <Row icon="groceries" title={jobsCopy[lang].page.title} note={waiting ? say.wishes(waiting) : jobsCopy[lang].page.does} onPress={go('/helper')} />
      </Section>

      <Section label={p.how}>
        <Row first icon="clock" {...p.pay} onPress={go('/setup?step=2')} />
        {pin ? <Row icon="home" {...widgetCopy[lang].pin} onPress={pin} /> : null}
        <Row icon="phone" {...say.permissions} onPress={go('/setup?step=5')} />
        <Row icon="message" title={nudges.title} note={nudges.note} label={nudges.title} on={nudges.on} onPress={nudges.toggle} />
        <Row icon="globe" title={say.language} below={<Segments options={LANGS} value={s.profile.lang} onPick={(id) => s.setProfile({ lang: id })} />} />
      </Section>

      {/* The sample tools are for looking around, so they wait behind one row. */}
      <Section>
        <OpenRow first icon="store" {...p.tryOut} open={tools} onPress={() => { setTools(!tools); setAsking(false); }}>
          <View style={{ paddingBottom: 6 }}>
            <Row {...say.bubble} onPress={go('/shop')} />
            {nudges.preview ? <Row title={nudges.preview.title} note={nudges.preview.note} onPress={nudges.preview.ready ? nudges.preview.show : undefined} /> : null}
            {s.demo ? (
              <Row title={say.reset} chevron={false} onPress={() => s.resetDemo()} />
            ) : asking ? (
              <Row
                title={p.putAside} note={p.putAsideNote}
                below={<View accessibilityLiveRegion="polite" style={{ gap: 4, paddingBottom: 4 }}><Button label={p.go} onPress={() => void visit()} /><View style={{ alignItems: 'center' }}><Quiet label={p.stay} onPress={() => setAsking(false)} /></View></View>} />
            ) : (
              <Row {...p.sample} onPress={() => { setFailed(false); setAsking(true); }} />
            )}
            {failed ? <T size="small" color={c.low} style={{ paddingBottom: 14 }}>{p.failed}</T> : null}
          </View>
        </OpenRow>
      </Section>

      {s.demo && !visiting ? <View style={{ paddingTop: 20 }}><Button label={say.ownMoney} onPress={() => { s.leaveDemo(); router.replace('/setup'); }} /></View> : null}
    </Screen>
  );
}
