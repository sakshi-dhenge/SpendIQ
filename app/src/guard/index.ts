import type { Guard } from './types.ts';

/** Fallback for platforms without a native guard: the web demo. */
export const guard: Guard = {
  platform: 'web',
  permissions: async () => ({ usage: 'unavailable', live: 'unavailable', overlay: 'unavailable', microphone: 'denied', notifications: 'unavailable', messages: 'unavailable' }),
  request: async () => 'unavailable',
  configure: async () => {},
  start: async () => {},
  stop: async () => {},
  isOn: async () => true,
  isRunning: async () => false,
  preview: async () => {},
  closeMoment: async () => {},
  messagesSince: async () => [],
  onInboxChanged: () => () => {},
  leaveApp: async () => {},
};
