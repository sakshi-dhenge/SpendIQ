import { router } from 'expo-router';
import { useEffect } from 'react';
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
import { ChoicePair, type Choice } from './Renewal.tsx';
import { shopPage } from './shopFacts.ts';
import { Suggestion } from './Suggestion.tsx';

/** Opens the shop's page and nothing more. We ask once how it went when they are back. */
export function goToShop(what: string, item: ShopItem, { shop, link }: Pick<Price, 'shop' | 'link'>) {
  useJobs.getState().leftToBuy(what);
  Linking.openURL(shopPage(shop, item.query, link ?? null)).catch(() => useJobs.getState().leftToBuy());
}

function choicesFor({ job }: Pick<JobCard, 'job'>, lang: Lang): [Choice, Choice] {
  const { cards: t, page } = jobsCopy[lang];
  const { stop, noteBasket, waitWithBasket, leftToBuy, watches } = useJobs.getState();
  const say = didCopy[lang];
  const done = (text: string, change: () => void) => justDid(text, andBack(useJobs, change));
  if (job.kind === 'watch') {
    if (job.asking) return [{ label: t.notYet, onPress: () => leftToBuy() }, { label: t.yes, onPress: () => done(say.done, () => stop(job.id)) }];
    const item = watches.find((w) => w.id === job.id)?.item;
    return [{ label: t.notAnyMore, onPress: () => done(item ? page.stopped(itemText(item, lang)) : say.done, () => stop(job.id)) }, { label: t.open(job.shop.shop), onPress: () => item && goToShop(job.id, item, job.shop) }];
  }
  const { shop, items } = job;
  const second = job.asking ? { label: t.yes, onPress: () => done(say.done, () => noteBasket(shop?.shop ?? '', items)) }
    : shop ? { label: t.open(shop.shop), onPress: () => goToShop('basket', items[0], shop) }
      : { label: t.compare, onPress: () => router.push({ pathname: '/ask', params: { q: job.ask } }) };
  return [{ label: t.notYet, onPress: () => done(say.later, waitWithBasket) }, second];
}

export const useJobChoices = (card: Pick<JobCard, 'job'>) => choicesFor(card, useStore((s) => s.profile.lang));

/** What the coach says when the shopping helper has something ready. It leads the helper's own page. */
export function JobLead({ card }: { card: Pick<JobCard, 'why' | 'title' | 'body' | 'job'> }) {
  const lang = useStore((s) => s.profile.lang);
  const { job } = card;
  const id = job.kind === 'watch' && !job.asking ? job.id : undefined;
  useEffect(() => {
    if (id) useJobs.getState().told(id);
  }, [id]);
  return <Suggestion why={card.why} title={card.title} body={card.body}><ChoicePair lead choices={choicesFor(card, lang)} /></Suggestion>;
}
