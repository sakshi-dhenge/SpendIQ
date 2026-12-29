/** `again` is how many shared the last big order, offered first. */
export type HomeQuestion =
  | { kind: 'splits'; id: string; spendId: string; subject: string; usual: number; again?: number }
  | { kind: 'worth'; id: string; spendId: string; subject: string };

export const askedAt = (q: HomeQuestion) => ({ at: q.kind === 'splits' ? 'shared_spend' : 'morning_after', subject: q.subject }) as const;
