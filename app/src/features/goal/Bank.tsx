import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import type { Kept, partsOf } from '../../core/moneyNow.ts';
import type { Lang } from '../../core/types.ts';
import { accountCopy } from '../../i18n/accounts.ts';
import { goalCopy } from '../../i18n/goal.ts';
import { goalBankCopy } from '../../i18n/goalBank.ts';
import { Amount, Chip, COLUMN, T } from '../../ui/kit.tsx';
import { BankLevel, useGlide } from '../../ui/BankLevel.tsx';
import { Row } from '../../ui/Row.tsx';
import { c } from '../../ui/tokens.ts';

/** A slim bar that grows as money goes in. */
export function Fill({ part }: { part: number }) {
  const at = useGlide(Math.min(1, Math.max(part ? 0.03 : 0.0001, part)));
  const style = useAnimatedStyle(() => ({ width: `${at.value * 100}%` as const }));
  return <View style={{ height: 4, borderRadius: 4 / 2, backgroundColor: c.track, overflow: 'hidden' }}><Animated.View style={[{ height: 4, borderRadius: 4 / 2, backgroundColor: c.saved }, style]} /></View>;
}

/** The bank as Goals needs it: what bills and budgets need, what is free, and what the virtual wallet holds. Money put aside is seen going from one to the other. */
export function Bank({ parts: p, promised, wallets, always, lang, onOut }: { parts: ReturnType<typeof partsOf>; promised: number; wallets: Kept[]; always: boolean; lang: Lang; onOut: (id: string) => void }) {
  const say = goalBankCopy[lang];
  const { holds, takeOut } = goalCopy[lang];
  const [open, setOpen] = useState(false);
  const inside = wallets.filter((w) => w.promised > 0);
  return (
    <BankLevel tall={212} parts={[
      { id: 'rest', name: say.rest(always), amount: p.rest, colour: c.step, quiet: true, onPress: () => router.push('/holds' as Href) },
      { id: 'free', name: accountCopy[lang].free, amount: p.free, colour: c.plan, big: 'title', note: p.short ? { text: holds.short(p.short), colour: c.over } : undefined },
      {
        id: 'wallet', name: say.wallet, amount: p.wallet, colour: c.saved, ink: c.saved, icon: 'wallet', big: 'h1', note: promised > p.wallet ? { text: holds.of(promised) } : undefined, open, onPress: () => setOpen(!open),
        inside: (
          <View style={{ paddingBottom: 4 }}>
            <T size="small" color={c.sub}>{say.stays}</T>
            {inside.map((w, i) => <Row key={w.id} first={!i} title={w.name} right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Amount value={w.has} w="s" style={COLUMN} />{w.has && w.has === w.promised ? <Chip label={takeOut} said={`${takeOut}, ${w.name}`} onPress={() => onOut(w.id)} /> : null}</View>} />)}
          </View>
        ),
      },
    ]} />
  );
}
