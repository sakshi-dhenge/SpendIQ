import { useStore } from '../../state/store.ts';

export const owner = () => useStore.getState().demo ? 'sample' : 'mine';
