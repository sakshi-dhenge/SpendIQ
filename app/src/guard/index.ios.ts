import { requireNativeModule } from 'expo';
import { getRecordingPermissionsAsync, requestRecordingPermissionsAsync } from 'expo-audio';
import * as Notifications from 'expo-notifications';
import { Linking } from 'react-native';
import type { Guard, PermissionState } from './types.ts';

const native = requireNativeModule<{
  configure(json: string): Promise<void>;
  liveAllowed(): Promise<boolean>;
  preview(categoryId: string): Promise<void>;
}>('SpendGuard');

const state = (granted: boolean): PermissionState => (granted ? 'granted' : 'denied');

const timed = async <V>(name: string, p: Promise<V>) => {
  const t = Date.now();
  const v = await p;
  console.error('SpendIQ check:', name, JSON.stringify(v), Date.now() - t);
  return v;
};

const permissions: Guard['permissions'] = async () => {
  const [live, microphone, notifications] = await Promise.all([
    timed('live', native.liveAllowed()),
    timed('mic', getRecordingPermissionsAsync()),
    timed('notifications', Notifications.getPermissionsAsync()),
  ]);
  return { usage: 'unavailable', live: state(live), overlay: 'unavailable', microphone: state(microphone.granted), notifications: state(notifications.granted) };
};

/** iOS never tells an app which app is open. The owner's Shortcuts automation runs "Show my budget" instead. */
export const guard: Guard = {
  platform: 'ios',
  permissions,
  request: async (p) => {
    if (p === 'usage' || p === 'overlay') return 'unavailable';
    const r = p === 'microphone' ? await requestRecordingPermissionsAsync() : p === 'notifications' ? await Notifications.requestPermissionsAsync() : undefined;
    // iOS asks once. After that, and always for Live Activities, the switch is on SpendIQ's page in Settings.
    if (!r?.granted && r?.canAskAgain !== true) await Linking.openSettings();
    return r ? state(r.granted) : (await permissions())[p];
  },
  configure: (config) => native.configure(JSON.stringify(config)),
  start: async () => {},
  stop: async () => {},
  isRunning: async () => false,
  preview: (categoryId) => native.preview(categoryId),
  closeMoment: async () => {},
};
