import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { readAnswer } from '../core/aboutAnswer.ts';
import { idOf, type Fact, type Tell } from '../core/about.ts';
import type { Category, Lang } from '../core/types.ts';
import { factLine, sourceLine } from '../i18n/about.ts';
import { knowCopy } from '../i18n/know.ts';
import { startCopy } from '../i18n/start.ts';
import { Icon } from '../ui/Icon.tsx';
import { T, Tap } from '../ui/kit.tsx';
import { c, radius } from '../ui/tokens.ts';
import { Fold } from './start/Fold.tsx';
import { AmountEdit, Chips, DateEdit, DayEdit, monthEnd, TextEdit } from './start/Rows.tsx';
import { dayKey } from '../core/money.ts';

/** Some facts only inform, so their line says that and not when we speak. */
const useOf = (f: Fact) => (f.key === 'habit' && ['small_spends', 'good_at_skipping', 'after_payday'].includes(f.subject) ? 'pattern' : f.key);
const editable = (f: Fact) => !['habit', 'pack', 'quiet'].includes(f.key);

function Editor({ f, lang, onChange }: { f: Tell; lang: Lang; onChange: (t: Tell) => void }) {
  const t = knowCopy[lang];
  const s = startCopy[lang];
  switch (f.key) {
    case 'goal': {
      const by = f.value.by ?? monthEnd(dayKey(new Date()), 3);
      return (
        <>
          <TextEdit label={s.row.name} value={f.value.name} max={28} lang={lang} onChange={(name) => name && onChange({ ...f, value: { ...f.value, name } })} />
          <AmountEdit label={s.row.amount} value={f.value.amount ?? 20_000} lang={lang} onChange={(amount) => onChange({ ...f, value: { ...f.value, amount } })} />
          <DateEdit value={by} lang={lang} onChange={(d) => onChange({ ...f, value: { ...f.value, by: d } })} />
        </>
      );
    }
    case 'goalWhy': return <TextEdit label={s.row.why} value={f.value} max={80} lang={lang} onChange={(value) => value && onChange({ ...f, value })} />;
    case 'payday': return <DayEdit value={f.value} last t={s} onChange={(value) => onChange({ ...f, value })} />;
    case 'pay': return <AmountEdit label={s.row.pay} value={f.value} lang={lang} onChange={(value) => onChange({ ...f, value })} />;
    case 'bill': return (
      <>
        <AmountEdit label={s.row.amount} value={f.value.amount} lang={lang} onChange={(amount) => onChange({ ...f, value: { ...f.value, amount } })} />
        {f.value.day ? <DayEdit value={f.value.day} last={false} t={s} onChange={(day) => onChange({ ...f, value: { ...f.value, day } })} /> : null}
      </>
    );
    case 'splits': return <Chips quiet value={f.value} options={[...new Set([1, 2, 3, 4, 5, 6, f.value])].map((n) => [n, t.people(n)])} onPick={(value) => onChange({ ...f, value })} />;
    case 'worth': return <Chips quiet value={f.value} options={[['yes', t.worth], ['no', t.notWorth]]} onPick={(value) => onChange({ ...f, value })} />;
    case 'card': return <Chips quiet value={f.value} options={[['credit', t.credit], ['debit', t.debit]]} onPick={(value) => onChange({ ...f, value })} />;
    // Read the same way as when it is said, so "nine" and "9" both work.
    case 'shoeSize': return <TextEdit label={t.change} value={f.value} max={12} lang={lang} onChange={(v) => { const [size] = readAnswer('shoeSize', v ?? '', new Date()).told; if (size) onChange(size); }} />;
    default: return null;
  }
}

/** Something just told arrives with a moment of green. */
function Fresh({ on, children }: { on: boolean; children: ReactNode }) {
  const p = useSharedValue(on ? 1 : 0);
  useEffect(() => { if (on) p.value = withTiming(0, { duration: 1600 }); }, [on, p]);
  const tint = useAnimatedStyle(() => ({ opacity: p.value }));
  return <View>{on ? <Animated.View style={[{ position: 'absolute', inset: 0, pointerEvents: 'none', backgroundColor: c.savedSoft }, tint]} /> : null}{children}</View>;
}

type Props = { f: Fact; first: boolean; open: boolean; fresh: boolean; still: boolean; lang: Lang; categories: Category[]; onOpen: () => void; onSave: (t: Tell) => void; onRemove: (id: string) => void };
export function FactRow({ f, first, open, fresh, still, lang, categories, onOpen, onSave, onRemove }: Props) {
  const t = knowCopy[lang];
  const [draft, setDraft] = useState<Tell>();
  useEffect(() => { if (!open) setDraft(undefined); }, [open]);
  const save = () => {
    if (draft) onSave(draft);
    setDraft(undefined);
  };
  const { key, value, subject } = f;
  const now = { key, value, ...(subject !== undefined && { subject }) } as Tell;
  const act = (label: string, onPress: () => void, solid?: boolean) => (
    <Tap onPress={onPress} style={{ flex: 1, minHeight: 46, borderRadius: radius.button, backgroundColor: solid ? c.ink : c.page, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, paddingVertical: 6 }}><T w="s" color={solid ? '#fff' : c.ink} style={{ textAlign: 'center' }}>{label}</T></Tap>
  );
  return (
    <Fresh on={fresh && !still}>
      <View style={{ borderTopWidth: first ? 0 : 1, borderColor: c.line }}>
        <Tap aria-expanded={open} onPress={onOpen} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 13 }}>
          <View style={{ flex: 1, gap: 3 }}>
            <T w="m" style={{ fontSize: 16, lineHeight: 22 }}>{factLine(f, lang, categories)}</T>
            {f.from === 'noticed' ? <T size="small" color={c.sub}>{sourceLine(f, lang)}</T> : null}
          </View>
          <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}><Icon name="next" size={18} color={c.sub} /></View>
        </Tap>
        <Fold open={open} still={still}>
          <View style={{ paddingHorizontal: 18, paddingBottom: 16, gap: 12 }}>
            <View style={{ gap: 4 }}>
              <T color={c.sub}>{t.use[useOf(f)]}</T>
              {f.from === 'noticed' ? null : <T size="small" color={c.sub}>{sourceLine(f, lang)}</T>}
            </View>
            {draft ? <View style={{ gap: 8 }}><Editor f={draft} lang={lang} onChange={setDraft} /></View> : null}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {act(t.remove, () => onRemove(idOf(f)))}
              {editable(f) ? (draft ? act(t.save, save, true) : act(t.change, () => setDraft(now))) : null}
            </View>
          </View>
        </Fold>
      </View>
    </Fresh>
  );
}
