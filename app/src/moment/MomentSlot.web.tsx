import { Component, lazy, Suspense, type ComponentProps, type ReactNode } from 'react';
import { retryChunk } from '../core/retry.ts';
import type { Moment as MomentType } from './Moment.tsx';

type Props = ComponentProps<typeof MomentType>;

class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

const LazyMoment = lazy(() => retryChunk(() => import('../screens/later.ts').then((m) => ({ default: m.MomentCard }))));

/** Loaded on demand on the web, only when the user opens the budget card over the demo shop. */
export function Moment(props: Props) {
  return (
    <Guard>
      <Suspense fallback={null}>
        <LazyMoment {...props} />
      </Suspense>
    </Guard>
  );
}
