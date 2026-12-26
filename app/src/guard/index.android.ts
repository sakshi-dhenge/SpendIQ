import { requireNativeModule } from 'expo';
import type { Guard } from './types.ts';

const native = requireNativeModule<Omit<Guard, 'platform' | 'configure'> & {
  configure(json: string): Promise<void>;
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
};
