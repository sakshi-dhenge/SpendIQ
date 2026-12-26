import { requireNativeModule } from 'expo';
import type { Guard } from './types.ts';

export type Placement = 'below' | 'cutout';
type AndroidGuard = Guard & {
  closeMoment(): Promise<void>;
  setPlacement(placement: Placement): Promise<void>;
};

const native = requireNativeModule<Omit<AndroidGuard, 'platform' | 'configure'> & {
  configure(json: string): Promise<void>;
}>('SpendGuard');

export const guard: AndroidGuard = {
  platform: 'android',
  permissions: () => native.permissions(),
  request: (permission) => native.request(permission),
  configure: (config) => native.configure(JSON.stringify(config)),
  start: () => native.start(),
  stop: () => native.stop(),
  isRunning: () => native.isRunning(),
  preview: (categoryId) => native.preview(categoryId),
  closeMoment: () => native.closeMoment(),
  setPlacement: (placement) => native.setPlacement(placement),
};
