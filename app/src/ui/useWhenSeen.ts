import { useIsFocused } from 'expo-router';
import { useState } from 'react';

/** Keeps the last value while another page covers this one, so a change is seen happening when they come back to it. */
export function useWhenSeen<V>(value: V): V {
  const focused = useIsFocused();
  const [seen, setSeen] = useState(value);
  if (focused && seen !== value) setSeen(value);
  return focused ? value : seen;
}
