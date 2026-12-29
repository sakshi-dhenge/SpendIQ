import { useStore } from '../state/store.ts';

/** Only the live demo on the web has people to choose from. `person.web.tsx` is that. */
export const ChangePerson = () => null;
export const useStarters = (): string[] | undefined => undefined;
export const startAgain = async () => useStore.getState().resetDemo();
