/** Web has no Android/iOS share intent; avoid bundling expo-sharing and the share parser on web. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  if (/^([\w.+-]+:\/\/)?\/*ask\/?\?/i.test(path)) return '/ask';
  return path;
}
