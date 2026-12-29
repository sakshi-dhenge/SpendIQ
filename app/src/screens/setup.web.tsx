import { lazyScreen } from '../ui/lazyScreen.web.tsx';
export default lazyScreen(() => import('./setup.page.tsx'), false);
