import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { toReview } from '../brain/now.ts';
import { clock, longDate } from '../core/format.ts';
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
import { waitsForYes } from '../state/ai.ts';
import type { DocumentKind, PickedFile } from '../services/types.ts';
import { justDid } from '../state/justDid.ts';
import { useStore } from '../state/store.ts';
import type { IconName } from '../ui/Icon.tsx';
import { Screen } from '../ui/Screen.tsx';
import { Button, Card, Chip, feedback, Panel, Section, T, Whisper } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { c } from '../ui/tokens.ts';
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

export default function Add() {
  const s = useStore();
  const { lang, copy } = useCopy();
  const t = copy.add;
  const spent = startCopy[lang].spent;
  const [busy, setBusy] = useState<DocumentKind>();
  const [said, setSaid] = useState<{ title: string; note: string }>();
  // Samples are for the sample month. They must never land in a real ledger.
  const samples = coach.mode === 'mock' || waitsForYes();
  const off = samples && !s.demo;
  const run = async (kind: DocumentKind) => {
    try {
      const file = samples ? { uri: 'sample', name: 'sample', mime: 'application/pdf' } : await pick(kind);
      if (!file) return;
      setBusy(kind);
      const { spends: found, partial } = await coach.readDocument(file, kind, s.categories);
      const r = s.importSpends(found);
      setSaid({ title: r.added ? t.added(r.added) : t.nothingNew, note: partial ? t.partial : r.duplicates ? t.duplicates(r.duplicates) : t.once });
    } catch {
      setSaid({ title: t.failed, note: t.failedNote });
    } finally {
      setBusy(undefined);
    }
  };
  // The first read of bank messages can raise many questions. One at a time, and the next takes the place of an answer.
  const [mark, setMark] = useState<{ of: string; to: string }>();
  const [r] = toReview(s.spends);
  // "Other" is where a payment waits until they say, so it is never shown as our guess.
  const choices = budgetOptions(s.categories, lang);
  const marked = mark?.of === r?.id ? mark?.to : r && r.categoryId !== NO_BUDGET ? r.categoryId : undefined;
  const guess = choices.find((k) => k.id === marked);
  const file = (x: Spend, to: Option) => {
    feedback('confirm');
    const { move, sheet } = whereCopy[lang];
    justDid(isOnePayee(x) ? move.done(x.merchant, to.name) : sheet.once(to.name), s.recategorise(x.id, to.id));
  };
  return (
    <Screen title={t.title} back>
      {/* A payment waiting for an answer is the only thing here that needs them, so it leads. A tap marks a budget, and the button files it. */}
      {r ? (
        <Suggestion key={r.id} why={t.review} title={payeeName(r.merchant, lang)} amount={r.amount} body={`${longDate(new Date(r.at), lang)}, ${clock(new Date(r.at), lang)}`}>
          <Choices label={t.review} options={choices} value={guess?.id} onPick={(id) => { feedback('tick'); setMark({ of: r.id, to: id }); }} />
          {guess ? <Button label={t.confirm(guess.name)} onPress={() => file(r, guess)} /> : null}
        </Suggestion>
      ) : null}
      <Unfold open={!!said} appear>
        {said ? <View accessibilityLiveRegion="polite"><Panel><Row first icon="check" title={said.title} note={said.note} /></Panel></View> : null}
      </Unfold>
      <BankMessages />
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
    </Screen>
  );
}
