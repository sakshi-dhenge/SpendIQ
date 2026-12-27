import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { toReview } from '../brain/now.ts';
import { clock, longDate, rupees } from '../core/format.ts';
import { NO_BUDGET } from '../core/merchants.ts';
import { BankMessages } from '../features/BankMessages.tsx';
import { Unfold, Whisper } from '../features/Open.tsx';
import { SkyButton, Suggestion } from '../features/Suggestion.tsx';
import { placesCopy } from '../i18n/places.ts';
import { startCopy } from '../i18n/start.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { categoryWords, otherWords } from '../i18n/words.ts';
import { coach } from '../services/coach.ts';
import type { DocumentKind, PickedFile } from '../services/types.ts';
import { useStore } from '../state/store.ts';
import type { IconName } from '../ui/Icon.tsx';
import { Screen } from '../ui/Screen.tsx';
import { Button, Chip, feedback, Row, Section, T } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

const WAYS: { kind: DocumentKind; icon: IconName }[] = [
  { kind: 'statement', icon: 'upload' },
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
  const off = coach.mode === 'mock' && !s.demo;
  const run = async (kind: DocumentKind) => {
    try {
      const file = coach.mode === 'mock' ? { uri: 'sample', name: 'sample', mime: 'application/pdf' } : await pick(kind);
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
  const [r] = toReview(s.spends);
  // "Other" is where a payment waits until they say, so it is never shown as our guess.
  const choices = [...s.categories.map((k) => ({ id: k.id, name: categoryWords(lang, k).name })), { id: NO_BUDGET, name: otherWords(lang).name }];
  const guess = r && r.categoryId !== NO_BUDGET ? choices.find((k) => k.id === r.categoryId) : undefined;
  const file = (id: string) => { feedback('tick'); s.recategorise(r.id, id); };
  return (
    <Screen title={t.title} back>
      {/* A payment waiting for an answer is the only thing here that needs them, so it has the page's one surface. */}
      {r ? (
        <View style={{ marginHorizontal: -8, paddingTop: 4, paddingBottom: 6 }}>
          <Suggestion key={r.id}>
            <View style={{ gap: 5, paddingHorizontal: 10 }}>
              <T size="small" color={c.sub}>{t.review}</T>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12 }}>
                <T w="s" style={{ flex: 1, fontSize: 19, lineHeight: 25, letterSpacing: -0.3 }}>{r.merchant}</T>
                <T w="s" style={{ fontSize: 19, lineHeight: 25, letterSpacing: -0.3 }}>{rupees(r.amount)}</T>
              </View>
              <T color={c.sub}>{`${longDate(new Date(r.at), lang)}, ${clock(new Date(r.at), lang)}`}</T>
            </View>
            <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 8 }}>
              {choices.map((k) => <Chip key={k.id} role="radio" label={k.name} on={k.id === guess?.id} onPress={() => file(k.id)} />)}
            </View>
            {guess ? <SkyButton label={t.confirm(guess.name)} onPress={() => file(guess.id)} /> : <View style={{ height: 2 }} />}
          </Suggestion>
        </View>
      ) : null}
      <Unfold open={!!said} appear>
        {said ? <View accessibilityLiveRegion="polite"><Row first icon="check" title={said.title} note={said.note} /></View> : null}
      </Unfold>
      <BankMessages />
      {off ? (
        // Three rows that all say "Soon" are three dead ends. One line says it once and offers what does work.
        <View style={{ gap: 16, paddingTop: 8 }}>
          <View style={{ gap: 4 }}><T w="s" size="big">{spent.title}</T><T color={c.sub}>{spent.note}</T></View>
          <View style={{ gap: 8 }}>
            <Button label={spent.add} onPress={() => router.push('/ask')} />
            <Button kind="soft" label={placesCopy[lang].add.tell} onPress={() => router.push('/moment')} />
          </View>
        </View>
      ) : (
        <>
          <Section style={{ marginTop: 4 }}>
            {WAYS.map((w, i) => <Row key={w.kind} first={!i} icon={w.icon} title={t.ways[w.kind].title} note={busy === w.kind ? t.reading : t.ways[w.kind].note} onPress={busy ? undefined : () => void run(w.kind)} chevron />)}
          </Section>
          <Whisper>{coach.mode === 'mock' ? t.footSample : t.footLive}</Whisper>
        </>
      )}
    </Screen>
  );
}
