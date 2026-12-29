// First, because everything after it reads what was saved.
import './src/state/room';
import 'expo-router/entry';
import { boot } from './src/boot';

boot();
