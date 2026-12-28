import 'expo-router/entry';
import { AppRegistry, Platform } from 'react-native';
import { startJobs } from './src/features/jobCheck';
import { startMessages } from './src/guard/messages';
import { MomentRoot } from './src/moment/MomentRoot';
import { startNudges } from './src/nudges';
import { startMail } from './src/state/mail';

// Outside React, so these also work while only the card over another app is open.
startNudges();
startMessages();
startMail();
startJobs();
if (Platform.OS === 'android') AppRegistry.registerComponent('moment', () => MomentRoot);
