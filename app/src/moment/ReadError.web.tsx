import { lazy, Suspense, type ComponentProps } from 'react';
import { retryChunk } from '../core/retry.ts';
import type { ReadError as ReadErrorType } from './ReadErrorView.tsx';

const LazyReadError = lazy(() => retryChunk(() => import('../screens/later.ts').then((m) => ({ default: m.ReadError }))));

/** Loaded only if local storage fails to hydrate. */
export function ReadError(props: ComponentProps<typeof ReadErrorType>) {
  return (
    <Suspense fallback={null}>
      <LazyReadError {...props} />
    </Suspense>
  );
}
