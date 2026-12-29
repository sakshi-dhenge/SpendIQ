import { createContext, useContext } from 'react';
import { night, type Tone } from './tokens.ts';

/** The coach speaks on black over other apps, and from the backdrop inside this one. Whatever it is made of takes its colours from here. */
export const ToneContext = createContext<Tone>(night);
export const useTone = () => useContext(ToneContext);
