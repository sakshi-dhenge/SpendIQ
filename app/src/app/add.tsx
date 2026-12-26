import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { View } from 'react-native';
import { clock, longDate, rupees } from '../core/format.ts';
import { coach } from '../services/coach.ts';
import type { DocumentKind, PickedFile } from '../services/types.ts';
import { useStore } from '../state/store.ts';
import type { IconName } from '../ui/Icon.tsx';
import { Screen } from '../ui/Screen.tsx';
import { Badge, Card, T, Tap } from '../ui/kit.tsx';
import { c, radius } from '../ui/tokens.ts';

const WAYS: { kind: DocumentKind; icon: IconName; title: string; note: string; verb: string }[] = [
  { kind: 'statement', icon: 'upload', title: 'Bank statement', note: 'Bank or card, as a PDF', verb: 'Upload' },
  { kind: 'upi_lite', icon: 'image', title: 'UPI Lite screenshots', note: 'Not in your bank statement', verb: 'Add' },
  { kind: 'receipt', icon: 'camera', title: 'Receipt', note: 'Pick a photo', verb: 'Scan' },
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
      setSaid({ title: r.added ? `${r.added} spends added` : 'Nothing new here', note: partial ? 'Some pages were hard to read, so a few spends may be missing.' : r.duplicates ? `${r.duplicates} were already counted, so I left them out.` : 'Each one is counted once.' });
    } catch {
      setSaid({ title: 'I couldn’t read that one', note: 'Nothing was changed. Try a clearer file, or type it to the coach.' });
    } finally {
      setBusy(undefined);
    }
  };
  const review = s.spends.filter((x) => x.needsReview);
  return (
    <Screen title="Add spending" back>
      <Card style={{ paddingHorizontal: 16 }}>
        {WAYS.map((w, i) => (
          <View key={w.kind} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
            <Badge icon={w.icon} />
            <View style={{ flex: 1 }}><T w="m">{w.title}</T><T size="small" color={c.sub}>{w.note}</T></View>
            <Tap disabled={!!busy || off} onPress={() => void run(w.kind)} style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: radius.button - 2, backgroundColor: c.page, alignItems: 'center', justifyContent: 'center' }}><T w="s" style={{ fontSize: 14 }}>{off ? 'Soon' : busy === w.kind ? 'Reading' : coach.mode === 'mock' ? 'Try sample' : w.verb}</T></Tap>
          </View>
        ))}
      </Card>
      {said ? <Card style={{ padding: 16, flexDirection: 'row', gap: 12, alignItems: 'center' }}><Badge icon="check" bg={c.savedSoft} fg={c.saved} /><View style={{ flex: 1 }} accessibilityLiveRegion="polite"><T w="m">{said.title}</T><T size="small" color={c.sub}>{said.note}</T></View></Card> : null}
      {review.length ? <T w="s" style={{ marginLeft: 4, marginTop: 4 }}>Is this right?</T> : null}
      {review.map((r) => (
        <Card key={r.id} style={{ padding: 16, gap: 12 }}>
          <View style={{ flexDirection: 'row' }}><View style={{ flex: 1 }}><T w="m">{r.merchant}</T><T size="small" color={c.sub}>{`${longDate(new Date(r.at))}, ${clock(new Date(r.at))}`}</T></View><T w="s">{rupees(r.amount)}</T></View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {s.categories.map((k) => { const on = k.id === r.categoryId; return <Tap key={k.id} accessibilityState={{ selected: on }} onPress={() => s.recategorise(r.id, k.id)} style={{ flexGrow: 1, minHeight: 44, paddingHorizontal: 10, borderRadius: radius.button - 2, backgroundColor: on ? c.ink : c.page, alignItems: 'center', justifyContent: 'center' }}><T size="small" w="s" color={on ? '#fff' : c.ink}>{k.name}</T></Tap>; })}
          </View>
        </Card>
      ))}
      <T size="small" color={c.sub} style={{ paddingHorizontal: 4 }}>{off ? 'Reading files isn’t connected yet. Until then, tell the coach what you buy as you buy it.' : coach.mode === 'mock' ? 'Sample files for now, so nothing leaves this phone.' : 'Files are read by Sarvam to find your spends. We don’t keep them.'}</T>
    </Screen>
  );
}
