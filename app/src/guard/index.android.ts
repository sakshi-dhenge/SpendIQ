import { requireNativeModule, type EventSubscription } from 'expo';
import { momentCopy } from '../i18n/moment.ts';
import { useStore } from '../state/store.ts';
import type { Guard } from './types.ts';

const native = requireNativeModule<Omit<Guard, 'platform' | 'start' | 'configure' | 'onInboxChanged'> & {
  start(enable: boolean): Promise<void>;
  configure(json: string): Promise<void>;
  addListener(event: 'onInboxChanged', listener: () => void): EventSubscription;
}>('SpendGuard');

export const guard: Guard = {
  platform: 'android',
  permissions: () => native.permissions(),
  request: (permission) => native.request(permission),
  configure: (config) => {
    const { lang } = useStore.getState().profile;
    const copy = momentCopy[lang];
    const over = lang === 'en-IN' ? 'Over' : copy.over;
    const typeAction = lang === 'en-IN' ? 'Type it' : copy.type;
    return native.configure(JSON.stringify({ ...config, over, typeAction }));
  },
  start: (mode) => native.start(mode === 'enable'),
  stop: () => native.stop(),
  isRunning: () => native.isRunning(),
  preview: (categoryId) => native.preview(categoryId),
  closeMoment: () => native.closeMoment(),
  messagesSince: (since) => native.messagesSince(since),
  onInboxChanged: (changed) => {
    const sub = native.addListener('onInboxChanged', changed);
    return () => sub.remove();
  },
  leaveApp: () => native.leaveApp(),
};
