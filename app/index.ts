import 'expo-router/entry';
import { AppRegistry, Platform } from 'react-native';
import { startMessages } from './src/guard/messages';
import { MomentRoot } from './src/moment/MomentRoot';
import { startNudges } from './src/nudges';

// Outside React, so both also work while only the card over another app is open.
startNudges();
startMessages();
if (Platform.OS === 'android') AppRegistry.registerComponent('moment', () => MomentRoot);
