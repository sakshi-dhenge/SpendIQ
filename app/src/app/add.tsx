import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, TextInput, View, useWindowDimensions } from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import { File } from 'expo-file-system';
import { statementText } from '../../modules/statement-text/index.ts';
import { checkRows, readStatement, type Statement } from '../core/statement/read.ts';
import { preview, restore, sizeOf, type Preview, type Sheet } from '../core/statement/share.ts';
import { statementCopy } from '../i18n/statement.ts';
import { SpendRow } from '../features/SpendRow.tsx';
import { toReview } from '../brain/now.ts';
import { clock, longDate, rupees, shortDate } from '../core/format.ts';
import { isOnePayee } from '../core/learned.ts';
import { NO_BUDGET } from '../core/merchants.ts';
import type { Spend } from '../core/types.ts';
import { BankMessages } from '../features/BankMessages.tsx';
import { budgetOptions, Choices, type Option } from '../features/Choices.tsx';
import { Suggestion } from '../features/Suggestion.tsx';
import { placesCopy } from '../i18n/places.ts';
import { startCopy } from '../i18n/start.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { whereCopy } from '../i18n/where.ts';
import { payeeName } from '../i18n/payee.ts';
import { coach } from '../services/coach.ts';
import { useAI, waitsForYes } from '../state/ai.ts';
import type { DocumentKind, PickedFile } from '../services/types.ts';
import { justDid } from '../state/justDid.ts';
import { useStore } from '../state/store.ts';
import type { IconName } from '../ui/Icon.tsx';
import { Screen } from '../ui/Screen.tsx';
import { Button, Card, Chip, feedback, OnPage, Panel, Section, T, typed, Whisper } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { c, radius, tall, TEXT } from '../ui/tokens.ts';
import { Unfold } from '../ui/Unfold.tsx';

const WAYS: { kind: DocumentKind; icon: IconName }[] = [
  { kind: 'statement', icon: 'file' },
  { kind: 'upi_lite', icon: 'image' },
  { kind: 'receipt', icon: 'camera' },
];

async function pick(kind: DocumentKind): Promise<PickedFile | undefined> {
  if (kind === 'statement') {
    const r = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
    const f = r.canceled ? undefined : r.assets[0];
    return f && { uri: f.uri, name: f.name, mime: f.mimeType ?? 'application/pdf' };
  }
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 });
  const f = r.canceled ? undefined : r.assets[0];
  return f && { uri: f.uri, name: f.fileName ?? 'photo.jpg', mime: f.mimeType ?? 'image/jpeg' };
}

type Step =
  | { kind: 'password'; wrong: boolean }
  | { kind: 'preview'; page: Preview }
  | { kind: 'error'; note: string }
  | { kind: 'result'; added: Spend[]; old: number; pending: Spend[]; days: string[]; partial: boolean; failed: boolean };

function CleanPage({ sheet }: { sheet: Sheet }) {
  const { lang } = useCopy();
  const [zoom, setZoom] = useState(false);
  const say = statementCopy[lang];
  const screen = useWindowDimensions();
  const width = zoom ? Math.max(sheet.width * 2, screen.width - 2 * TEXT) : screen.width - 2 * TEXT;
  const height = width * sheet.height / sheet.width;
  return (
    <Card>
      <ScrollView horizontal showsHorizontalScrollIndicator={zoom}>
        <View accessible accessibilityLabel={sheet.marks.flatMap((m) => m.text ?? []).join(', ')} style={{ width, height }}>
          <Svg width={width} height={height} viewBox={`0 0 ${sheet.width} ${sheet.height}`}>
            <Rect width={sheet.width} height={sheet.height} fill="white" />
            {sheet.marks.map((m, i) => m.text
              ? <SvgText key={i} x={m.x} y={m.y} fontFamily="Courier" fontSize={sizeOf(m)} fill="black">{m.text}</SvgText>
              : <Rect key={i} x={m.x} y={m.y - 6} width={m.w} height={6} fill="rgb(179,179,179)" />)}
          </Svg>
        </View>
      </ScrollView>
      <Chip label={zoom ? say.fit : say.zoom} onPress={() => setZoom(!zoom)} />
    </Card>
  );
}

function StatementFlow({ close }: { close: () => void }) {
  const { lang, copy } = useCopy();
  const say = statementCopy[lang], start = startCopy[lang];
  const ai = useAI((s) => s.on);
  const categories = useStore((s) => s.categories);
  const [step, setStep] = useState<Step>();
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState('');
  const [limit, setLimit] = useState(12);
  const [index, setIndex] = useState(0);
  const cache = useRef<string | undefined>(undefined);
  const active = useRef(false);
  const discard = () => {
    const uri = cache.current;
    cache.current = undefined;
    // Only the temporary copy Expo made for this picker is ours to remove.
    if (uri && uri.includes('/DocumentPicker/')) {
      try {
        const file = new File(uri);
        if (file.exists) file.delete();
      } catch {
        // The OS can evict this cache entry between the picker and cleanup.
        console.warn('Statement cache cleanup was unavailable');
      }
    }
  };
  const save = (rows: Spend[]) => {
    const store = useStore.getState();
    const ids = new Set(store.spends.map((s) => s.id));
    const { duplicates } = store.importSpends(rows);
    return { old: duplicates, added: useStore.getState().spends.filter((s) => !ids.has(s.id)) };
  };
  const finish = (statement: Statement, failed = false) => {
    if (!active.current) return;
    if (statement.picture || (!statement.checked && !statement.unchecked.length)) {
      setStep({ kind: 'error', note: statement.picture ? say.picture : say.invalid });
      return;
    }
    setStep({ kind: 'result', ...save(statement.proved), days: statement.unchecked,
      pending: statement.pending.map((r) => r.spend), partial: statement.partial, failed });
  };
  const confirm = (row: Spend) => {
    if (step?.kind !== 'result') return;
    const r = save([row]);
    setStep({ ...step, old: step.old + r.old, added: [...step.added, ...r.added], pending: step.pending.filter((x) => x !== row) });
  };
  const read = async (key = '') => {
    setPassword('');
    setBusy(true);
    try {
      if (!statementText) return setStep({ kind: 'error', note: say.unavailable });
      const answer = await statementText.read(cache.current!, key);
      if (!active.current) return;
      if ('error' in answer && answer.error === 'locked') return setStep({ kind: 'password', wrong: !!key });
      discard();
      if ('error' in answer) return setStep({ kind: 'error', note: say.invalid });
      const page = coach.mode === 'live' && useAI.getState().on ? preview(answer.pages, answer.sizes) : undefined;
      if (page) setStep({ kind: 'preview', page });
      else finish(readStatement(answer.pages));
    } catch {
      setStep({ kind: 'error', note: say.invalid });
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    active.current = true;
    let cancelled = false;
    async function open() {
      if (!statementText) return setStep({ kind: 'error', note: say.unavailable });
      const file = await pick('statement');
      if (!file) { if (!cancelled) close(); return; }
      cache.current = file.uri;
      if (cancelled) return discard();
      await read();
    }
    void open().catch(() => setStep({ kind: 'error', note: say.invalid }));
    return () => { cancelled = true; active.current = false; discard(); };
  }, []);
  const send = async () => {
    if (step?.kind !== 'preview' || busy || !useAI.getState().on) return;
    setBusy(true);
    try {
      const answer = await coach.readDocument(step.page.file, 'statement', []);
      if (!active.current) return;
      if (!answer.spends.length) return finish(checkRows(step.page.fields, false), true);
      const restored = restore(step.page, answer.spends);
      finish({ ...restored, partial: restored.partial || answer.partial });
    } catch {
      finish(checkRows(step.page.fields, false), true);
    } finally {
      setBusy(false);
    }
  };
  const title = copy.add.ways.statement.title;
  return (
    <Screen key={step?.kind} title={title} back>
      {!step ? <Whisper>{copy.add.reading}</Whisper> : null}
      {step?.kind === 'error' ? (
        <Card><T>{step.note}</T><Button label={start.spent.add} onPress={() => router.replace('/ask')} /><Button kind="soft" label={start.back} onPress={close} /></Card>
      ) : null}
      {step?.kind === 'password' ? (
        <Card style={{ gap: 16 }}>
          <View style={{ gap: 4 }}><T size="big" w="s">{say.locked}</T><T color={c.sub}>{say.local}</T></View>
          <View style={{ paddingHorizontal: 16, backgroundColor: c.soft, borderRadius: radius.inner }}>
            <TextInput accessibilityLabel={say.password} secureTextEntry autoCorrect={false} autoCapitalize="none" autoComplete="off" importantForAutofill="no"
              value={password} editable={!busy} maxLength={128} onChangeText={setPassword} returnKeyType="done" placeholder={say.password} placeholderTextColor={c.sub}
              onSubmitEditing={() => { if (password && !busy) void read(password); }} style={[typed(lang), { minHeight: tall.button }]} />
          </View>
          {step.wrong ? <T color={c.over} accessibilityLiveRegion="polite">{say.retry}</T> : null}
          <Button disabled={!password || busy} label={busy ? copy.add.reading : say.unlock} onPress={() => void read(password)} />
          <Button kind="soft" disabled={busy} label={say.later} onPress={close} />
        </Card>
      ) : null}
      {step?.kind === 'preview' ? (
        <>
          <OnPage style={{ gap: 8 }}><T size="big" w="s">{say.preview}</T><T color={c.onSky}>{say.why}</T></OnPage>
          <CleanPage key={index} sheet={step.page.sheets[index]} />
          {step.page.sheets.length > 1 ? (
            <OnPage style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Chip label={start.back} disabled={!index || busy} onPress={() => setIndex(index - 1)} />
              <T>{say.page(index + 1, step.page.sheets.length)}</T>
              <Chip label={say.next} disabled={index === step.page.sheets.length - 1 || busy} onPress={() => setIndex(index + 1)} />
            </OnPage>
          ) : null}
          <Button label={busy ? copy.add.reading : say.send} disabled={busy || !ai || index < step.page.sheets.length - 1} onPress={() => void send()} />
          <Button kind="soft" label={say.later} disabled={busy} onPress={close} />
        </>
      ) : null}
      {step?.kind === 'result' ? (
        <>
          <OnPage style={{ gap: 4 }}>
            <T size="h1" w="s" accessibilityLiveRegion="polite">{say.total(step.added.length + step.old + step.pending.length)}</T>
            <T color={c.onSky}>{say.split(step.old, step.added.length)}</T>
          </OnPage>
          {step.days.length || step.partial || step.failed ? (
            <Card style={{ gap: 4 }}>
              {step.days.length ? <T color={c.low}>{say.dates(step.days.map((d) => shortDate(new Date(d + 'T12:00:00'), lang)).join(', '))}</T> : null}
              {step.failed ? <T>{say.failed}</T> : step.partial ? <T>{copy.add.partial}</T> : null}
            </Card>
          ) : null}
          {step.pending.length ? (
            <Section label={say.check}>
              {step.pending.slice(0, limit).map((row, i) => (
                <Row key={row.id} first={!i} title={payeeName(row.merchant, lang)} note={shortDate(new Date(row.at + 'T12:00:00'), lang)}
                  right={<T w="s">{rupees(row.amount)}</T>} act={<Chip label={start.add} onPress={() => confirm(row)} />} />
              ))}
              {limit < step.pending.length ? <Button kind="soft" label={say.more} onPress={() => setLimit(limit + 24)} /> : null}
            </Section>
          ) : null}
          {step.added.length ? (
            <Section label={say.fresh}>
              {step.added.slice(0, limit).map((s, i) => <SpendRow key={s.id} s={s} category={categories.find((c) => c.id === s.categoryId)} withDate first={!i} />)}
              {limit < step.added.length ? <Button kind="soft" label={say.more} onPress={() => setLimit(limit + 24)} /> : null}
            </Section>
          ) : null}
          <Button label={say.done} onPress={close} />
        </>
      ) : null}
    </Screen>
  );
}

export default function Add() {
  const s = useStore();
  const { lang, copy } = useCopy();
  const t = copy.add;
  const spent = startCopy[lang].spent;
  const [busy, setBusy] = useState<DocumentKind>();
  const [said, setSaid] = useState<{ title: string; note: string }>();
  const [read, setRead] = useState<string[]>([]);
  // Samples are for the sample month. They must never land in a real ledger.
  const samples = coach.mode === 'mock' || waitsForYes();
  const off = samples && !s.demo;
  const [statement, setStatement] = useState(false);
  const run = async (kind: DocumentKind) => {
    if (kind === 'statement' && !(samples && s.demo)) { setStatement(true); return; }
    try {
      const file = samples ? { uri: 'sample', name: 'sample', mime: 'application/pdf' } : await pick(kind);
      if (!file) return;
      setBusy(kind);
      const { spends: found, partial } = await coach.readDocument(file, kind, s.categories);
      const had = new Set(useStore.getState().spends.map((x) => x.id));
      const r = s.importSpends(found);
      setRead(useStore.getState().spends.flatMap((x) => (had.has(x.id) ? [] : [x.id])));
      setSaid({ title: r.added ? t.added(r.added) : t.nothingNew, note: partial ? t.partial : r.duplicates ? t.duplicates(r.duplicates) : t.once });
    } catch {
      setSaid({ title: t.failed, note: t.failedNote });
    } finally {
      setBusy(undefined);
    }
  };
  // The first read of bank messages can raise many questions. One at a time, and the next takes the place of an answer.
  const [mark, setMark] = useState<{ of: string; to: string }>();
  // The sample month has some from the start. There only what was just read in is asked about.
  const [r] = toReview(s.spends).filter((x) => !s.demo || read.includes(x.id));
  // "Other" is where a payment waits until they say, so it is never shown as our guess.
  const choices = budgetOptions(s.categories, lang);
  const marked = mark?.of === r?.id ? mark?.to : r && r.categoryId !== NO_BUDGET ? r.categoryId : undefined;
  const guess = choices.find((k) => k.id === marked);
  const file = (x: Spend, to: Option) => {
    feedback('confirm');
    const { move, sheet } = whereCopy[lang];
    justDid(isOnePayee(x) ? move.done(x.merchant, to.name) : sheet.once(to.name), s.recategorise(x.id, to.id));
  };
  if (statement) return <StatementFlow close={() => setStatement(false)} />;
  return (
    <Screen title={t.title} back>
      <Unfold open={!!said} appear>
        {said ? <View accessibilityLiveRegion="polite"><Panel>
          <Row first icon="check" title={said.title} note={said.note} />
          {s.spends.filter((x) => read.includes(x.id)).map((x) => <SpendRow key={x.id} s={x} category={s.categories.find((k) => k.id === x.categoryId)} withDate />)}
        </Panel></View> : null}
      </Unfold>
      <BankMessages />
      {off && statementText ? (
        <Panel><Row first icon="file" title={t.ways.statement.title} note={t.ways.statement.note} onPress={() => void run('statement')} /></Panel>
      ) : null}
      {off ? (
        // Three rows that all say "Soon" are three dead ends. One line says it once and offers what does work.
        <Card style={{ gap: 16 }}>
          <View style={{ gap: 4 }}><T w="s" size="big">{spent.title}</T><T color={c.sub}>{spent.note}</T></View>
          <View style={{ gap: 8 }}>
            <Button label={spent.add} onPress={() => router.push('/ask')} />
            <Button kind="soft" label={placesCopy[lang].add.tell} onPress={() => router.push({ pathname: '/moment', params: { buying: '1' } })} />
          </View>
        </Card>
      ) : (
        <>
          <Section>
            {/* These do something at once instead of opening a page, so each ends in its verb. */}
            {WAYS.map((w, i) => { const go = busy ? undefined : () => void run(w.kind); return <Row key={w.kind} first={!i} icon={w.icon} title={t.ways[w.kind].title} note={busy === w.kind ? t.reading : t.ways[w.kind].note} onPress={go} act={go ? <Chip label={t.ways[w.kind].verb} said={`${t.ways[w.kind].verb}, ${t.ways[w.kind].title}`} onPress={go} /> : undefined} />; })}
          </Section>
          <Whisper>{samples ? t.footSample : t.footLive}</Whisper>
        </>
      )}
      {/* A payment waiting for an answer comes after what they opened the page for. A tap marks a budget, and the button files it. */}
      {r ? (
        <Suggestion key={r.id} why={t.review} title={payeeName(r.merchant, lang)} amount={r.amount} body={`${longDate(new Date(r.at), lang)}, ${clock(new Date(r.at), lang)}`}>
          <Choices label={t.review} options={choices} value={guess?.id} onPick={(id) => { feedback('tick'); setMark({ of: r.id, to: id }); }} />
          {guess ? <Button label={t.confirm(guess.name)} onPress={() => file(r, guess)} /> : null}
        </Suggestion>
      ) : null}
    </Screen>
  );
}
