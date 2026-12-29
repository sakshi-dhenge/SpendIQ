import { Linking } from 'react-native';
import type { Price, JobCard } from '../core/jobs.ts';
import type { ShopItem } from '../core/shopping.ts';
import type { Lang } from '../core/types.ts';
import { didCopy } from '../i18n/did.ts';
import { jobsCopy } from '../i18n/jobs.ts';
import { itemText } from '../i18n/shopping.ts';
import { useJobs } from '../state/jobs.ts';
import { andBack, justDid } from '../state/justDid.ts';
import { useStore } from '../state/store.ts';
import type { Choice } from './Renewal.tsx';
import { shopPage } from './shopFacts.ts';

/** Opens the shop's page and nothing more. We ask once how it went when they are back. */
export function goToShop(id: string, item: ShopItem, { shop, link }: Pick<Price, 'shop' | 'link'>) {
  useJobs.getState().leftToBuy(id);
  Linking.openURL(shopPage(shop, item.query, link ?? null)).catch(() => useJobs.getState().leftToBuy());
}

function choicesFor({ job }: Pick<JobCard, 'job'>, lang: Lang): [Choice, Choice] {
  const { cards: t, page } = jobsCopy[lang];
  const { stop, leftToBuy, watches } = useJobs.getState();
  const say = didCopy[lang];
  const done = (text: string, change: () => void) => justDid(text, andBack(useJobs, change));
  if (job.asking) return [{ label: t.notYet, onPress: () => leftToBuy() }, { label: t.yes, onPress: () => done(say.done, () => stop(job.id)) }];
  const item = watches.find((w) => w.id === job.id)?.item;
  return [{ label: t.notAnyMore, onPress: () => done(item ? page.stopped(itemText(item, lang)) : say.done, () => stop(job.id)) }, { label: t.open(job.shop.shop), onPress: () => item && goToShop(job.id, item, job.shop) }];
}

export const useJobChoices = (card: Pick<JobCard, 'job'>) => choicesFor(card, useStore((s) => s.profile.lang));
