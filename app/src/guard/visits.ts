import { AppState } from 'react-native';
import { useVisits } from '../state/visits.ts';
import { guard } from './index';

export function startVisits() {
  const read = () => void guard.visits?.().then((seen) => useVisits.setState({ seen }), () => console.warn('Visits could not be read'));
  read();
  AppState.addEventListener('change', (s) => s === 'active' && read());
}
