import 'expo-router/entry';
import { AppRegistry, Platform } from 'react-native';
import { MomentRoot } from './src/moment/MomentRoot';
import { startNudges } from './src/nudges';

// Outside React, so a purchase made in the card over another app also updates the plan.
startNudges();
if (Platform.OS === 'android') AppRegistry.registerComponent('moment', () => MomentRoot);
