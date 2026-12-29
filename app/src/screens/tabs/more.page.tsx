import { router, type Href } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { View } from 'react-native';
import { current } from '../../core/about.ts';
import { monthlyTotal, running } from '../../core/repeats.ts';
import { LANGUAGES } from '../../core/langs.ts';
import { useNudgeSettings } from '../../features/NudgeSettings.tsx';
import { leaving, StartAgain, toSample, useChangePerson } from '../../features/person';
import { usePause } from '../../features/usePause.ts';
import { ChoicePair } from '../../features/Renewal.tsx';
import { useAlerts } from '../../features/start/useAlerts.ts';
import { comeBack, useVisiting } from '../../features/start/visit.ts';
import { usePinWidget } from '../../guard/usePinWidget.ts';
import { rupees } from '../../core/format.ts';
import { factLine } from '../../i18n/about.ts';
import { goalCopy } from '../../i18n/goal.ts';
import { jobsCopy } from '../../i18n/jobs.ts';
import { knowCopy } from '../../i18n/know.ts';
import { placesCopy } from '../../i18n/places.ts';
import { seesCopy } from '../../i18n/sees.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { widgetCopy } from '../../i18n/widget.ts';
import { useAbout } from '../../state/about.ts';
import { useJobs } from '../../state/jobs.ts';
import { useRepeatChoices } from '../../state/repeats.ts';
import { useNow, useStore } from '../../state/store.ts';
import { Screen } from '../../ui/Screen.tsx';
import { Button, Card, Panel, T } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { Segments } from '../../ui/Segments.tsx';
import { c } from '../../ui/tokens.ts';

/** One setting on one line, with what is chosen or counted at the right. What it does is said to a screen reader here, and on the page where it opens. */
function Line({ title, value, does, ...rest }: { title: string; value?: string; does?: string } & Omit<ComponentProps<typeof Row>, 'title' | 'right' | 'label'>) {
  return <Row {...rest} title={title} label={[title, value && does?.includes(value) ? undefined : value, does].filter(Boolean).join('. ')} right={value ? <T color={c.sub} style={{ maxWidth: '50%', textAlign: 'right' }}>{value}</T> : undefined} />;
}
const Does = ({ children }: { children: string }) => <T size="small" color={c.sub}>{children}</T>;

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
  const pause = usePause();
  const alerts = useAlerts();
  const visiting = useVisiting();
  const person = useChangePerson();
  /** The one row that is open. A switch opens when it is turned, to say what that does. */
  const [open, setOpen] = useState<'look' | 'nudges' | 'pause' | 'try'>();
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const look = s.profile.look ?? 'light';
  const turn = (id: NonNullable<typeof open>) => () => setOpen(open === id ? undefined : id);
  const go = (href: Href) => () => router.push(href);

  const visit = () => toSample().catch(() => { setAsking(false); setFailed(true); });
  const back = () => void leaving().then(comeBack).then((ok) => ok && router.replace('/'));

  return (
    <Screen tab title={say.title}>
      {visiting ? (
        <Card>
          <T color={c.sub}>{p.visiting}</T>
          <Button label={p.back} onPress={back} />
        </Card>
      ) : null}

      <Panel>
        {person ? <Line first {...person} /> : null}
        <Line first={!person} title={know.title} does={noticed ? factLine(noticed, lang, s.categories) : know.count(facts.length)} onPress={go('/about')} />
        <Line title={copy.setup.pay.title} does={copy.setup.pay.note} onPress={go('/setup?step=2')} />
        <Line title={goalCopy[lang].cushion.title} value={rupees(s.profile.cushion ?? 0)} does={goalCopy[lang].cushion.note} onPress={go('/wallet?do=cushion')} />
      </Panel>

      <Panel>
        <Line first title={say.add.title} does={say.add.note} onPress={go('/add')} />
        <Line title={say.repeats} value={due.length ? String(due.length) : undefined} does={due.length ? say.repeatsFound(due.length, monthlyTotal(due)) : say.repeatsNone} onPress={go('/repeats')} />
        <Line title={jobsCopy[lang].page.title} value={waiting ? String(waiting) : undefined} does={waiting ? say.wishes(waiting) : jobsCopy[lang].page.does} onPress={go('/helper')} />
      </Panel>

      <Panel>
        <Line first title={say.language} value={LANGUAGES[lang].name} onPress={go('/language')} />
        <Line title={say.look.title} value={say.look[look]} open={open === 'look'} onPress={turn('look')}>
          <Segments options={[['light', say.look.light], ['dark', say.look.dark], ['auto', say.look.auto]]} value={look} onPick={(id) => s.setProfile({ look: id })} />
        </Line>
        {pin ? <Line title={widgetCopy[lang].pin.title} does={widgetCopy[lang].pin.note} onPress={pin} /> : null}
        {/* What is off or blocked is said on the page itself, because nothing else would tell them. */}
        <Line title={copy.setup.apps.title} note={alerts.on === false ? copy.setup.apps.off : undefined} does={alerts.on === false ? copy.setup.apps.off : say.permissions} onPress={go('/setup?step=5')} />
        <Line title={nudges.title} does={nudges.note} on={nudges.on} open={open === 'nudges' || (s.nudges && !nudges.on)} onPress={() => { setOpen('nudges'); nudges.toggle(); }}><Does>{nudges.note}</Does></Line>
        {pause ? <Line title={pause.title} does={pause.note} on={pause.on} open={open === 'pause' || (s.pause && !pause.on)} onPress={() => { setOpen('pause'); pause.toggle(); }}><Does>{pause.note}</Does></Line> : null}
        <Line title={seesCopy[lang].title} does={seesCopy[lang].more} onPress={go('/sees')} />
        <Line title={p.tryOut.title} does={p.tryOut.note} open={open === 'try'} onPress={() => { turn('try')(); setAsking(false); }}>
          <View>
            <Row title={say.bubble.note} onPress={go('/shop')} />
            {pause ? <Row {...pause.show} onPress={go('/shop?show=pause')} /> : null}
            {nudges.preview ? <Row title={nudges.preview.title} note={nudges.preview.note} onPress={nudges.preview.ready ? nudges.preview.show : undefined} /> : null}
            {s.demo ? (
              <StartAgain told />
            ) : asking ? (
              <Row
                title={p.putAside} note={p.putAsideNote}
                below={<View accessibilityLiveRegion="polite"><ChoicePair lead choices={[{ label: p.stay, onPress: () => setAsking(false) }, { label: p.go, onPress: () => void visit() }]} /></View>} />
            ) : (
              <Row {...p.sample} onPress={() => { setFailed(false); setAsking(true); }} />
            )}
            {failed ? <T size="small" color={c.low} style={{ paddingBottom: 12 }}>{p.failed}</T> : null}
          </View>
        </Line>
      </Panel>

      {s.demo && !visiting ? <View style={{ paddingTop: 12 }}><Button label={say.ownMoney} onPress={() => void leaving().then(() => { s.leaveDemo(); router.replace('/setup'); })} /></View> : null}
    </Screen>
  );
}
