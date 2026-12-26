import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCopy } from '../i18n/useCopy.ts';
import { Moment } from '../moment/Moment.tsx';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

export default function MomentScreen() {
  const { categoryId = 'food', buying } = useLocalSearchParams<{ categoryId?: string; buying?: string }>();
  const inset = useSafeAreaInsets();
  const { copy } = useCopy();
  return (
    <View style={{ flex: 1 }}>
      <Pressable accessibilityLabel={copy.close} onPress={leave} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(8,10,9,.5)' }} />
      <View style={{ paddingTop: Math.max(inset.top, 8), paddingHorizontal: 8 }}>
        <Moment key={`${categoryId}${buying}`} categoryId={categoryId} buying={buying === '1'} onClose={leave} />
      </View>
    </View>
  );
}
