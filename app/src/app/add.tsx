import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { toReview } from '../brain/now.ts';
import { clock, longDate, rupees } from '../core/format.ts';
import { NO_BUDGET } from '../core/merchants.ts';
import { BankMessages } from '../features/BankMessages.tsx';
import { placesCopy } from '../i18n/places.ts';
import { startCopy } from '../i18n/start.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { categoryWords, otherWords } from '../i18n/words.ts';
import { coach } from '../services/coach.ts';
import type { DocumentKind, PickedFile } from '../services/types.ts';
import { useStore } from '../state/store.ts';
import type { IconName } from '../ui/Icon.tsx';
import { Screen } from '../ui/Screen.tsx';
import { Badge, Button, Card, T, Tap } from '../ui/kit.tsx';
import { c, radius } from '../ui/tokens.ts';

const WAYS: { kind: DocumentKind; icon: IconName }[] = [
  { kind: 'statement', icon: 'upload' },
  { kind: 'upi_lite', icon: 'image' },
  { kind: 'receipt', icon: 'camera' },
];

/** The first read of bank messages can raise many questions. A few at a time, and the next one takes the place of an answer. */
const REVIEW_AT_ONCE = 5;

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
  const review = toReview(s.spends).slice(0, REVIEW_AT_ONCE);
  // "Other" is where a payment waits until they say, so it is never shown as our guess.
  const choices = [...s.categories.map((k) => ({ id: k.id, name: categoryWords(lang, k).name })), { id: NO_BUDGET, name: otherWords(lang).name }];
  const reviewing = review.length ? (
    <>
      <T w="s" size="big" accessibilityRole="header" style={{ marginLeft: 4 }}>{t.review}</T>
      {review.map((r) => (
        <Card key={r.id} style={{ padding: 16, gap: 12 }}>
          <View style={{ flexDirection: 'row' }}><View style={{ flex: 1 }}><T w="m">{r.merchant}</T><T size="small" color={c.sub}>{`${longDate(new Date(r.at), lang)}, ${clock(new Date(r.at), lang)}`}</T></View><T w="s">{rupees(r.amount)}</T></View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {choices.map((k) => { const on = k.id === r.categoryId && k.id !== NO_BUDGET; return <Tap key={k.id} accessibilityState={{ selected: on }} onPress={() => s.recategorise(r.id, k.id)} style={{ flexGrow: 1, flexBasis: '30%', minHeight: 44, paddingHorizontal: 10, borderRadius: radius.button - 2, backgroundColor: on ? c.ink : c.page, alignItems: 'center', justifyContent: 'center' }}><T size="small" w="s" color={on ? '#fff' : c.ink}>{k.name}</T></Tap>; })}
          </View>
        </Card>
      ))}
    </>
  ) : null;
  return (
    <Screen title={t.title} back>
      {/* A payment waiting for an answer is the only thing here that needs them, so it comes before the ways to add more. */}
      {reviewing}
      {said ? <Card style={{ padding: 16, flexDirection: 'row', gap: 12, alignItems: 'center' }}><Badge icon="check" bg={c.savedSoft} fg={c.saved} /><View style={{ flex: 1 }} accessibilityLiveRegion="polite"><T w="m">{said.title}</T><T size="small" color={c.sub}>{said.note}</T></View></Card> : null}
      <BankMessages />
      {off ? (
        // Three rows that all say "Soon" are three dead ends. One card says it once and offers what does work.
        <Card style={{ padding: 18, gap: 14 }}>
          <View style={{ gap: 4 }}><T w="s" size="big">{spent.title}</T><T color={c.sub}>{spent.note}</T></View>
          <View style={{ gap: 8 }}>
            <Button label={spent.add} onPress={() => router.push('/ask')} />
            <Button kind="soft" label={placesCopy[lang].add.tell} onPress={() => router.push('/moment')} />
          </View>
        </Card>
      ) : (
        <>
          <Card style={{ paddingHorizontal: 16 }}>
            {WAYS.map((w, i) => (
              <View key={w.kind} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
                <Badge icon={w.icon} />
                <View style={{ flex: 1 }}><T w="m">{t.ways[w.kind].title}</T><T size="small" color={c.sub}>{t.ways[w.kind].note}</T></View>
                <Tap disabled={!!busy} onPress={() => void run(w.kind)} style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: radius.button - 2, backgroundColor: c.page, alignItems: 'center', justifyContent: 'center' }}><T w="s" style={{ fontSize: 14 }}>{busy === w.kind ? t.reading : coach.mode === 'mock' ? t.sample : t.ways[w.kind].verb}</T></Tap>
              </View>
            ))}
          </Card>
          <T size="small" color={c.sub} style={{ paddingHorizontal: 4 }}>{coach.mode === 'mock' ? t.footSample : t.footLive}</T>
        </>
      )}
    </Screen>
  );
}
