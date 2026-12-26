import 'expo-router/entry';
import { AppRegistry, Platform } from 'react-native';
import { MomentRoot } from './src/moment/MomentRoot';

if (Platform.OS === 'android') AppRegistry.registerComponent('moment', () => MomentRoot);
