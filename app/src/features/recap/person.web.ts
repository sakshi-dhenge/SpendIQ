import { personNow } from '../../state/people.ts';

export const owner = () => personNow() ?? 'mine';
