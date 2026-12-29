import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useReducer, useRef } from 'react';
import { BackHandler, Platform } from 'react-native';

const web = Platform.OS === 'web';
/** A browser that has nowhere to go back to says nothing, so nobody waits for it longer than this. */
const SILENT = 200;

type Go = (go: () => void | Promise<boolean>) => void;

/**
 * The phone's Back, and the browser's, take one step inside a page that has steps of its own. `back` is that step, or nothing on its first one.
 * A browser only knows addresses, so while there is a step it gets one more entry with the same address, and Back uses that up.
 * Returns what to call to go to another page: it takes the extra entry away first, or the next Back would lead nowhere. A `go` that
 * comes to nothing says false, and they are still here.
 */
export function useStepBack(back: (() => void) | undefined): Go {
  const { go, listen } = useSteps(back);
  useFocusEffect(listen);
  return go;
}

/** The same for what lies over the whole app and is no page of it. */
export function useStepBackOver(back: () => void): Go {
  const { go, listen } = useSteps(back);
  useEffect(listen, [listen]);
  return go;
}

function useSteps(back: (() => void) | undefined): { go: Go; listen: () => () => void } {
  const [, again] = useReducer((n: number) => n + 1, 0);
  const step = useRef(back);
  step.current = back;
  const extra = useRef(false);
  /** They are on their way to another page, so nothing is added or taken any more. */
  const going = useRef(false);
  const taken = useRef<() => void>(undefined);
  const take = useCallback((then: () => void) => {
    extra.current = false;
    const once = () => { if (taken.current !== once) return; taken.current = undefined; then(); };
    taken.current = once;
    window.history.back();
    setTimeout(once, SILENT);
  }, []);
  const listen = useCallback(() => {
    going.current = false;
    if (!web) {
      const on = BackHandler.addEventListener('hardwareBackPress', () => { if (!step.current) return false; step.current(); return true; });
      return () => on.remove();
    }
    const popped = (e: PopStateEvent) => {
      if (!taken.current && !extra.current) return;
      // The router must not see it: the address is the same.
      e.stopImmediatePropagation();
      if (taken.current) return taken.current();
      extra.current = false;
      step.current?.();
    };
    window.addEventListener('popstate', popped, true);
    return () => window.removeEventListener('popstate', popped, true);
  }, []);
  const deep = !!back;
  useEffect(() => {
    if (!web || going.current || taken.current) return;
    if (deep && !extra.current) { window.history.pushState(window.history.state, ''); extra.current = true; }
    else if (!deep && extra.current) take(() => {});
  });
  const go: Go = useCallback((to) => {
    going.current = true;
    const run = async () => { if (await to() === false) { going.current = false; again(); } };
    if (web && extra.current) take(() => void run()); else void run();
  }, [take]);
  return { go, listen };
}
