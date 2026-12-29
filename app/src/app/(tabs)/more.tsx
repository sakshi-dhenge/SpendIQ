import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { current } from '../../core/about.ts';
import { monthlyTotal, running } from '../../core/repeats.ts';
import type { Lang } from '../../core/types.ts';
import { useNudgeSettings } from '../../features/NudgeSettings.tsx';
import { ChangePerson, startAgain } from '../../features/person';
import { usePause } from '../../features/usePause.ts';
import { ChoicePair } from '../../features/Renewal.tsx';
import { useAlerts } from '../../features/start/useAlerts.ts';
import { comeBack, useVisiting, visitSample } from '../../features/start/visit.ts';
import { usePinWidget } from '../../guard/usePinWidget.ts';
import { rupees } from '../../core/format.ts';
import { factLine } from '../../i18n/about.ts';
import { didCopy } from '../../i18n/did.ts';
import { goalCopy } from '../../i18n/goal.ts';
import { jobsCopy } from '../../i18n/jobs.ts';
import { knowCopy } from '../../i18n/know.ts';
import { placesCopy } from '../../i18n/places.ts';
import { seesCopy } from '../../i18n/sees.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { widgetCopy } from '../../i18n/widget.ts';
import { useAbout } from '../../state/about.ts';
import { useJobs } from '../../state/jobs.ts';
import { justDid } from '../../state/justDid.ts';
import { useRepeatChoices } from '../../state/repeats.ts';
import { useNow, useStore } from '../../state/store.ts';
import { Screen } from '../../ui/Screen.tsx';
import { Button, Card, Panel, Section, T } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { Segments } from '../../ui/Segments.tsx';
import { c } from '../../ui/tokens.ts';

const LANGS: [Lang, string][] = [['en-IN', 'English'], ['hi-IN', 'हिन्दी'], ['mr-IN', 'मराठी']];
export default function More() {
  const s = useStore();
  const { lang, copy } = useCopy();
  const pin = usePinWidget('check');
  const say = copy.more;
  const p = placesCopy[lang].more;
  const know = knowCopy[lang];
  const t = useNow();
  const facts = current(useAbout((x) => x.book), t);
  const paid = facts.some((f) => f.key === 'payday');
  const noticed = facts.find((f) => f.from === 'noticed');
  const choices = useRepeatChoices((x) => x.choices);
  const jobs = useJobs();
  const waiting = s.wishes.length + jobs.watches.length;
  const due = running(s.spends, t, choices);
  const nudges = useNudgeSettings();
  const pause = usePause();
  const alerts = useAlerts();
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
        <Card>
          <T color={c.sub}>{p.visiting}</T>
          <Button label={p.back} onPress={back} />
        </Card>
      ) : null}

      <ChangePerson />

      {/* What it has learned is the part no other app has, so it leads, with the latest thing it noticed. */}
      <Panel>
        <Row
          first icon="user" onPress={go('/about')}
          title={<T size="big" w="s">{know.title}</T>}
          note={<T size="small" color={c.sub} numberOfLines={2}>{noticed ? factLine(noticed, lang, s.categories) : know.count(facts.length)}</T>} />
      </Panel>

      <Section label={p.month}>
        <Row first icon="file" {...say.add} onPress={go('/add')} />
        <Row icon="repeat" title={say.repeats} note={due.length ? say.repeatsFound(due.length, monthlyTotal(due)) : say.repeatsNone} onPress={go('/repeats')} />
        <Row icon="groceries" title={jobsCopy[lang].page.title} note={waiting ? say.wishes(waiting) : jobsCopy[lang].page.does} onPress={go('/helper')} />
      </Section>

      <Section label={p.how}>
        <Row first icon="language" title={say.language} below={<Segments options={LANGS} value={s.profile.lang} onPick={(id) => s.setProfile({ lang: id })} />} />
        <Row icon="image" title={say.look.title} below={<Segments options={[['auto', say.look.auto], ['light', say.look.light], ['dark', say.look.dark]]} value={s.profile.look ?? 'auto'} onPick={(id) => s.setProfile({ look: id === 'auto' ? undefined : id })} />} />
        <Row icon="cash" title={paid ? p.pay.title : p.income} note={p.pay.note} onPress={go('/setup?step=2')} />
        <Row icon="shield" title={goalCopy[lang].cushion.title} note={s.profile.cushion ? undefined : goalCopy[lang].cushion.note} right={s.profile.cushion ? <T w="s">{rupees(s.profile.cushion)}</T> : undefined} onPress={go('/wallet?do=cushion')} />
        {pin ? <Row icon="home" {...widgetCopy[lang].pin} onPress={pin} /> : null}
        <Row icon="phone" {...say.permissions} note={alerts.on === false ? copy.setup.apps.off : say.permissions.note} onPress={go('/setup?step=5')} />
        <Row icon="shield" title={seesCopy[lang].title} note={seesCopy[lang].more} onPress={go('/sees')} />
        <Row icon="bell" title={nudges.title} note={nudges.note} label={nudges.title} on={nudges.on} onPress={nudges.toggle} />
        {pause ? <Row icon="clock" title={pause.title} note={pause.note} label={pause.title} on={pause.on} onPress={pause.toggle} /> : null}
      </Section>

      {/* The sample tools are for looking around, so they wait behind one row. */}
      <Section>
        <Row first icon="store" {...p.tryOut} open={tools} onPress={() => { setTools(!tools); setAsking(false); }}>
          <View>
            <Row {...say.bubble} onPress={go('/shop')} />
            {pause ? <Row {...pause.show} onPress={go('/shop?show=pause')} /> : null}
            {nudges.preview ? <Row title={nudges.preview.title} note={nudges.preview.note} onPress={nudges.preview.ready ? nudges.preview.show : undefined} /> : null}
            {s.demo ? (
              <Row
                title={say.reset} open={asking} onPress={() => setAsking(!asking)}>
                <T size="small" color={c.sub}>{didCopy[lang].wipes}</T>
                <ChoicePair lead choices={[{ label: p.stay, onPress: () => setAsking(false) }, { label: didCopy[lang].restart, onPress: async () => { await startAgain(); setAsking(false); justDid(didCopy[lang].again); router.replace('/'); } }]} />
              </Row>
            ) : asking ? (
              <Row
                title={p.putAside} note={p.putAsideNote}
                below={<View accessibilityLiveRegion="polite"><ChoicePair lead choices={[{ label: p.stay, onPress: () => setAsking(false) }, { label: p.go, onPress: () => void visit() }]} /></View>} />
            ) : (
              <Row {...p.sample} onPress={() => { setFailed(false); setAsking(true); }} />
            )}
            {failed ? <T size="small" color={c.low} style={{ paddingBottom: 12 }}>{p.failed}</T> : null}
          </View>
        </Row>
      </Section>

      {s.demo && !visiting ? <View style={{ paddingTop: 12 }}><Button label={say.ownMoney} onPress={() => { s.leaveDemo(); router.replace('/setup'); }} /></View> : null}
    </Screen>
  );
}
