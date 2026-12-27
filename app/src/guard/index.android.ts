import { requireNativeModule, type EventSubscription } from 'expo';
import type { Guard } from './types.ts';

const native = requireNativeModule<Omit<Guard, 'platform' | 'configure' | 'onInboxChanged'> & {
  configure(json: string): Promise<void>;
  addListener(event: 'onInboxChanged', listener: () => void): EventSubscription;
}>('SpendGuard');

export const guard: Guard = {
  platform: 'android',
  permissions: () => native.permissions(),
  request: (permission) => native.request(permission),
  configure: (config) => native.configure(JSON.stringify(config)),
  start: () => native.start(),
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
