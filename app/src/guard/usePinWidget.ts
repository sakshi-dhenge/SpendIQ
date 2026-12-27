import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { guard } from './index';

export function usePinWidget(mode: 'check' | 'offer' | false) {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    const pin = guard.pinWidget;
    if (!mode || !pin) {
      setAvailable(false);
      return;
    }
    let active = true;
    const check = (how: 'check' | 'offer') => void pin(how).then((ok) => {
      if (active) setAvailable((shown) => ok && (mode === 'check' || how === 'offer' || shown));
    }).catch(() => { if (active) setAvailable(false); });
    check(mode);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') check('check'); });
    return () => { active = false; sub.remove(); };
  }, [mode]);
  return mode && available ? () => {
    setAvailable(false);
    void guard.pinWidget?.('pin').catch(() => console.warn('Could not add the widget'));
  } : undefined;
}
