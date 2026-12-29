import type { VetoPage } from '../../brain/recap/index.ts';

/** The skip that cost most, when we know what it was. */
export function biggest({ skips }: VetoPage) {
  const [most] = [...skips].sort((a, b) => b.amount - a.amount);
  return most?.item ? { ...most, item: most.item } : undefined;
}
