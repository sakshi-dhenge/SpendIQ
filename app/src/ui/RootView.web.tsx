import type { ComponentType } from 'react';
import type { ViewProps } from 'react-native';
// Direct leaf import keeps GestureHandlerRootViewContext shared with lazy chunks without pulling the 177 KB RNGH barrel into index.js.
// @ts-expect-error Metro resolves the compiled JS leaf directly on web; its declaration lives under lib/typescript.
import GestureHandlerRootView from 'react-native-gesture-handler/lib/module/components/GestureHandlerRootView';

export const RootView: ComponentType<ViewProps> = GestureHandlerRootView;
