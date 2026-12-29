import { coach } from '../../services/coach.ts';

export const hasLiveCoach = () => coach.mode === 'live';
export const loadStartCoach = async () => coach;
export function warmStartCoach(onReady: (ok: boolean) => void) {
  onReady(coach.mode === 'live');
}
