import { coach } from '../../services/coach.ts';

export const hasLiveCoach = () => coach.mode === 'live';
export const loadStartCoach = async () => coach;
