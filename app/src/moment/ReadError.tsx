import { View } from 'react-native';
import { shoppingCopy } from '../i18n/shopping.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { T } from '../ui/kit.tsx';
import { NightButton } from '../ui/night.tsx';
import { EDGE, night, PAD, radius } from '../ui/tokens.ts';

export function ReadError({ retry, close }: { retry: () => void; close?: () => void }) {
  const { copy, lang } = useCopy();
  return (
    <View style={{ marginHorizontal: EDGE, marginTop: 48, padding: PAD, gap: 16, backgroundColor: night.bg, borderRadius: radius.night }}>
      <T accessibilityRole="alert" color={night.ink} w="s" size="big">{copy.add.failed}</T>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {close ? <NightButton flex={1} label={copy.close} onPress={close} /> : null}
        <NightButton flex={1} kind="light" label={shoppingCopy[lang].again} onPress={retry} />
      </View>
    </View>
  );
}
