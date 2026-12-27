import { router } from 'expo-router';
import { useEffect } from 'react';
import { Linking, View } from 'react-native';
import type { Price, JobCard } from '../core/jobs.ts';
import type { ShopItem } from '../core/shopping.ts';
import { jobsCopy } from '../i18n/jobs.ts';
import { useJobs } from '../state/jobs.ts';
import { useStore } from '../state/store.ts';
import { T } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';
import { ChoicePair, type Choice } from './Renewal.tsx';
import { shopPage } from './shopFacts.ts';

/** Opens the shop's page and nothing more. We ask once how it went when they are back. */
export function goToShop(what: string, item: ShopItem, { shop, link }: Pick<Price, 'shop' | 'link'>) {
  useJobs.getState().leftToBuy(what);
  Linking.openURL(shopPage(shop, item.query, link ?? null)).catch(() => useJobs.getState().leftToBuy());
}

function choicesFor({ job }: Pick<JobCard, 'job'>, t: (typeof jobsCopy)['en-IN']['cards']): [Choice, Choice] {
  const { stop, noteBasket, waitWithBasket, leftToBuy, watches } = useJobs.getState();
  if (job.kind === 'watch') {
    if (job.asking) return [{ label: t.notYet, onPress: () => leftToBuy() }, { label: t.yes, onPress: () => stop(job.id) }];
    const item = watches.find((w) => w.id === job.id)?.item;
    return [{ label: t.notAnyMore, onPress: () => stop(job.id) }, { label: t.open(job.shop.shop), onPress: () => item && goToShop(job.id, item, job.shop) }];
  }
  const { shop, items } = job;
  const second = job.asking ? { label: t.yes, onPress: () => noteBasket(shop?.shop ?? '', items) }
    : shop ? { label: t.open(shop.shop), onPress: () => goToShop('basket', items[0], shop) }
      : { label: t.compare, onPress: () => router.push({ pathname: '/ask', params: { q: job.ask } }) };
  return [{ label: t.notYet, onPress: waitWithBasket }, second];
}

export const useJobChoices = (card: Pick<JobCard, 'job'>) => choicesFor(card, jobsCopy[useStore((s) => s.profile.lang)].cards);

/** What the coach says when the shopping helper has something ready. It leads the helper's own page. */
export function JobLead({ card }: { card: Pick<JobCard, 'why' | 'title' | 'body' | 'job'> }) {
  const t = jobsCopy[useStore((s) => s.profile.lang)].cards;
  const { job } = card;
  const id = job.kind === 'watch' && !job.asking ? job.id : undefined;
  useEffect(() => {
    if (id) useJobs.getState().told(id);
  }, [id]);
  return (
    <>
      <View style={{ gap: 5, paddingHorizontal: 10 }}>
        <T size="small" color={c.sub}>{card.why}</T>
        <T w="s" style={{ fontSize: 19, lineHeight: 25, letterSpacing: -0.3 }}>{card.title}</T>
        <T color={c.sub}>{card.body}</T>
      </View>
      <ChoicePair lead choices={choicesFor(card, t)} />
    </>
  );
}
