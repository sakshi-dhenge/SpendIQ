// Direct leaf import keeps GestureHandlerRootViewContext shared with lazy chunks without pulling the 177 KB RNGH barrel into index.js.
import GestureHandlerRootView from 'react-native-gesture-handler/lib/module/components/GestureHandlerRootView';

export const RootView = GestureHandlerRootView;
