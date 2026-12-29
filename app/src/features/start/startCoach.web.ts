import { retryChunk } from '../../core/retry.ts';

export const hasLiveCoach = () => Boolean(process.env.EXPO_PUBLIC_COACH_URL?.replace(/\/+$/, ''));
export const loadStartCoach = () => retryChunk(() => import('../../screens/later.ts')).then((m) => m.coach);
