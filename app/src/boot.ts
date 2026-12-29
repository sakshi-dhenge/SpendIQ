import { AppRegistry, AppState, Platform } from 'react-native';
import { startJobs } from './features/jobCheck';
import { startHourly } from './guard/hourly';
import { startMessages } from './guard/messages';
import { startVisits } from './guard/visits';
import { readPaid } from './guard/whileClosed';
import { MomentRoot } from './moment/MomentRoot';
import { startNudges } from './nudges';
import { startMail } from './state/mail';
import { startSeen } from './state/seen';

export function boot() {
  // Outside React, so these also work while only the card over another app is open.
  startNudges();
  startHourly();
  if (Platform.OS === 'android') {
    AppRegistry.registerComponent('moment', () => MomentRoot);
    // `PaidTask.kt` starts it, with the app closed or open.
    AppRegistry.registerHeadlessTask('spendiq-paid', () => () => readPaid());
  }

  /** The hourly reading runs this file too, with nothing on the screen. It reads by itself, once, and looks up no prices. */
  function opened() {
    startMessages();
    startMail();
    startVisits();
    startJobs();
    void startSeen();
  }
  if (AppState.currentState === 'active') opened();
  else {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      sub.remove();
      opened();
    });
  }
}
