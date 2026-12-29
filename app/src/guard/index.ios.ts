import { requireOptionalNativeModule } from 'expo';
import { getRecordingPermissionsAsync, requestRecordingPermissionsAsync } from 'expo-audio';
import * as Notifications from 'expo-notifications';
import { Linking } from 'react-native';
import type { Guard, PermissionState } from './types.ts';

/** Missing in Expo Go, which has none of our Swift. There the app runs without the Dynamic Island. */
const native = requireOptionalNativeModule<{
  configure(json: string): Promise<void>;
  liveAllowed(): Promise<boolean>;
  preview(categoryId: string): Promise<void>;
}>('SpendGuard');

const state = (granted: boolean): PermissionState => (granted ? 'granted' : 'denied');

/** A phone that has just started can take half a minute to answer this, and nothing else on the page should wait for it. */
const notificationsAllowed = () =>
  Promise.race([
    Notifications.getPermissionsAsync().then((p) => p.granted),
    new Promise<boolean>((done) => setTimeout(() => done(false), 1000)),
  ]);

const permissions: Guard['permissions'] = async () => {
  const [live, microphone, notifications] = await Promise.all([native?.liveAllowed(), getRecordingPermissionsAsync(), notificationsAllowed()]);
  return { usage: 'unavailable', live: live === undefined ? 'unavailable' : state(live), overlay: 'unavailable', microphone: state(microphone.granted), notifications: state(notifications), messages: 'unavailable' };
};

/** iOS never tells an app which app is open. The owner's Shortcuts automation runs "Show my budget" instead. */
export const guard: Guard = {
  platform: 'ios',
  permissions,
  request: async (p) => {
    if (p === 'usage' || p === 'overlay' || p === 'messages') return 'unavailable';
    const r = p === 'microphone' ? await requestRecordingPermissionsAsync() : p === 'notifications' ? await Notifications.requestPermissionsAsync() : undefined;
    // iOS asks once. After that, and always for Live Activities, the switch is on SpendIQ's page in Settings.
    if (!r?.granted && r?.canAskAgain !== true) await Linking.openSettings();
    return r ? state(r.granted) : (await permissions())[p];
  },
  configure: async (config) => native?.configure(JSON.stringify(config)),
  start: async () => {},
  stop: async () => {},
  isOn: async () => true,
  isRunning: async () => false,
  preview: async (categoryId) => native?.preview(categoryId),
  closeMoment: async () => {},
  messagesSince: async () => [],
  onInboxChanged: () => () => {},
  leaveApp: async () => {},
};
