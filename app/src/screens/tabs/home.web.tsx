import { useWindowDimensions } from 'react-native';
import { WIDE } from '../../features/stageState.ts';
import { usePerson } from '../../state/people.ts';
import { useStore } from '../../state/store.ts';
import { lazyScreen } from '../../ui/lazyScreen.web.tsx';

const LazyHome = lazyScreen(() => import('../later.ts').then((m) => ({ default: m.Home })), true);

/** On wide screens first visit redirects straight to `/setup?demo=1`, so skip mounting Home (and its `later` chunk) for that single frame. */
export default function HomeWeb(props: Record<string, unknown>) {
  const { width } = useWindowDimensions();
  const demo = useStore((s) => s.demo);
  const met = usePerson((s) => s.met);
  if (demo && !met && width >= WIDE) return null;
  return <LazyHome {...props} />;
}
