import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Moment } from '../moment/Moment.tsx';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

export default function MomentScreen() {
  const { categoryId = 'food' } = useLocalSearchParams<{ categoryId?: string }>();
  const inset = useSafeAreaInsets();
  return (
    <View style={{ flex: 1 }}>
      <Pressable accessibilityLabel="Close" onPress={leave} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(8,10,9,.5)' }} />
      <View style={{ paddingTop: Math.max(inset.top, 8), paddingHorizontal: 8 }}>
        <Moment categoryId={categoryId} onClose={leave} />
      </View>
    </View>
  );
}
