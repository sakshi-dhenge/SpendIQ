import type { ReactNode } from 'react';

/** On a phone the app is just the app. The web version adds a phone frame and demo controls. */
export const Stage = ({ children }: { children: ReactNode }) => <>{children}</>;
