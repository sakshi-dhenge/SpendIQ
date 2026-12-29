import { Component, lazy, Suspense, type ComponentType, type ReactNode } from 'react';
import { View } from 'react-native';
import { retryChunk } from '../core/retry.ts';
import { c } from './tokens.ts';

type Mod = { default: ComponentType<Record<string, unknown>> };

class Guard extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/** Loads a web route chunk on demand, retrying transient post-publish 404s. */
export function lazyScreen(load: () => Promise<Mod>, transparent = false): ComponentType<Record<string, unknown>> {
  const Page = lazy(() => retryChunk(load));
  const fallback = transparent ? null : <View style={{ flex: 1, backgroundColor: c.page }} />;
  return function LazyRoute(props: Record<string, unknown>) {
    return (
      <Guard fallback={fallback}>
        <Suspense fallback={fallback}>
          <Page {...props} />
        </Suspense>
      </Guard>
    );
  };
}
