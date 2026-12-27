import { requireNativeModule } from 'expo';

const native = requireNativeModule<{ lastUsed(pkg: string): Promise<number | null>; openApp(pkg: string): Promise<boolean> }>('SpendGuard');

export const lastUsed = async (pkg: string): Promise<Date | undefined> => {
  const at = await native.lastUsed(pkg);
  return at ? new Date(at) : undefined;
};
export const openApp = (pkg: string) => native.openApp(pkg);
