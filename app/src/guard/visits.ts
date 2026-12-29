import { AppState } from 'react-native';
import { useVisits } from '../state/visits.ts';
import { guard } from './index';

export function startVisits() {
  const failed = () => console.warn('Visits could not be read');
  const read = () => {
    void guard.visits?.().then((seen) => useVisits.setState({ seen }), failed);
    void guard.nudges?.().then((nudges) => useVisits.setState({ nudges }), failed);
  };
  read();
  AppState.addEventListener('change', (s) => s === 'active' && read());
}
