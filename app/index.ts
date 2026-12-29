// First, because everything after it reads what was saved.
import './src/state/room';
import 'expo-router/entry';
import { AppRegistry, AppState, Platform } from 'react-native';
import { startJobs } from './src/features/jobCheck';
import { startHourly } from './src/guard/hourly';
import { startMessages } from './src/guard/messages';
import { startVisits } from './src/guard/visits';
import { readPaid } from './src/guard/whileClosed';
import { MomentRoot } from './src/moment/MomentRoot';
import { startNudges } from './src/nudges';
import { startMail } from './src/state/mail';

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
}
if (AppState.currentState === 'active') opened();
else {
  const sub = AppState.addEventListener('change', (state) => {
    if (state !== 'active') return;
    sub.remove();
    opened();
  });
}
