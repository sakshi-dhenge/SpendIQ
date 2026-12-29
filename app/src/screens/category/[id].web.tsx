import { lazyScreen } from '../../ui/lazyScreen.web.tsx';
export default lazyScreen(() => import('../later.ts').then((m) => ({ default: m.Category })), false);
