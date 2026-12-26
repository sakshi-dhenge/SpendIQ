import type { Guard } from './types.ts';

/** Fallback for platforms without a native guard: the web demo and, for now, iOS. */
export const guard: Guard = {
  platform: 'web',
  permissions: async () => ({ usage: 'unavailable', live: 'unavailable', overlay: 'unavailable', microphone: 'denied', notifications: 'unavailable' }),
  request: async () => 'unavailable',
  configure: async () => {},
  start: async () => {},
  stop: async () => {},
  isRunning: async () => false,
  preview: async () => {},
  closeMoment: async () => {},
};
