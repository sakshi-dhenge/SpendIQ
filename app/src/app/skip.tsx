import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import { longDate, rupees } from '../core/format.ts';
import { priceOf, rangesFor, sumOf, type Price } from '../core/skips.ts';
import type { Skip, SkipRange } from '../core/types.ts';
import { itemWords } from '../i18n/items.ts';
import { skipAmount, skipsCopy } from '../i18n/skips.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { readAmount } from '../services/parse.ts';
import { useDid } from '../state/did.ts';
import { andBack, justDid } from '../state/justDid.ts';
import { removeSkip } from '../state/skips.ts';
import { now, useStore } from '../state/store.ts';
import { Button, feedback, Pair, SavedBadge, T, Tap, typed } from '../ui/kit.tsx';
import { Sheet } from '../ui/Sheet.tsx';
import { c, PAD, radius, tall } from '../ui/tokens.ts';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/skips'));

/** One skip, to change what it would have cost or to take it out. One tap does either, and the page behind says so with a way back. */
export default function SkipSheet() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  // As it was when it was opened, so a removal doesn't empty the sheet while it goes down.
  const [skip] = useState(() => useStore.getState().skips.find((s) => s.id === id));
  useEffect(() => { if (!skip) leave(); }, [skip]);
  return skip ? <Sheet onClose={leave}><One s={skip} /></Sheet> : null;
}

function One({ s }: { s: Skip }) {
  const { lang, copy } = useCopy();
  const say = skipsCopy[lang];
  // An exact amount needs no ranges, only the right one in its place.
  const exact = !!s.amount && !s.range;
  const [typing, setTyping] = useState(exact);
  const [draft, setDraft] = useState('');
  const ranges = useMemo(() => rangesFor(useStore.getState().spends, { shop: s.shop, categoryId: s.categoryId }, now()), [s]);
  const name = itemWords(lang, s.item);
  const done = useRef(false);
  const once = (act: () => void) => { if (done.current) return; done.current = true; feedback('confirm'); act(); leave(); };
  const costs = (price: Price) => once(() => {
    // A lower price can also take money out of the wallet, and that is written in the second store.
    let store = () => {};
    const did = andBack(useDid, () => { store = andBack(useStore, () => useStore.getState().priceSkip(s.id, price)); });
    justDid(say.changed(name, skipAmount(lang, sumOf([{ ...s, range: undefined, ...price }]))), () => { store(); did(); });
  });
  const ok = readAmount(draft);
  const type = () => { if (ok > 0) costs({ amount: ok }); };
  const range = (r: SkipRange) => <Button key={r.from} kind={s.range && s.range.from === r.from && s.range.to === r.to ? 'ink' : 'soft'} label={say.range(r)} onPress={() => costs(priceOf(r))} />;
  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <SavedBadge size={48} />
        <View style={{ flex: 1 }}>
          <T size="big" w="s" numberOfLines={2} accessibilityRole="header">{name}</T>
          <T size="small" color={c.sub}>{longDate(new Date(s.at), lang)}</T>
        </View>
        {s.amount ? <T size="big" w="s" color={c.saved}>{skipAmount(lang, sumOf([s]))}</T> : <T size="small" color={c.sub}>{say.noAmount}</T>}
      </View>
      <T w="m">{say.ask}</T>
      {typing ? (
        <View style={{ gap: 8 }}>
          <TextInput autoFocus={!exact} value={draft} onChangeText={setDraft} onSubmitEditing={type} keyboardType="decimal-pad" placeholder={s.amount && !s.range ? rupees(s.amount) : '₹'} placeholderTextColor={c.sub} accessibilityLabel={say.ask} style={[typed(lang), { minHeight: tall.button, borderRadius: radius.inner, backgroundColor: c.soft, paddingHorizontal: PAD }]} />
          {exact ? <Button label={say.save} disabled={!ok} onPress={type} /> : <Pair><Button kind="soft" label={say.back} onPress={() => setTyping(false)} /><Button label={say.save} disabled={!ok} onPress={type} /></Pair>}
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <Pair>{range(ranges[0])}{range(ranges[1])}</Pair>
          <Pair>{range(ranges[2])}<Button kind="soft" label={say.typeIt} onPress={() => setTyping(true)} /></Pair>
        </View>
      )}
      <Tap onPress={() => once(() => justDid(say.removed, removeSkip(s.id)))} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><T w="m">{say.remove}</T></Tap>
    </View>
  );
}
