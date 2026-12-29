import { lazyScreen } from '../ui/lazyScreen.web.tsx';
export default lazyScreen(() => import('./hello/setup.tsx'), false);
