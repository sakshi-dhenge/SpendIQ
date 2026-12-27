/** Only Android tells an app when another one was last opened. Everywhere else the answer is unknown. */
export const lastUsed = async (_pkg: string): Promise<Date | undefined> => undefined;
/** False when the app isn't on this phone or can't be opened from here. */
export const openApp = async (_pkg: string): Promise<boolean> => false;
