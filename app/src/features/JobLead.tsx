import { router } from 'expo-router';
import { useEffect } from 'react';
import { Linking, View } from 'react-native';
import type { Price, JobCard } from '../core/jobs.ts';
import type { ShopItem } from '../core/shopping.ts';
import { jobsCopy } from '../i18n/jobs.ts';
import { useJobs } from '../state/jobs.ts';
import { useStore } from '../state/store.ts';
import { T } from '../ui/kit.tsx';
import { night } from '../ui/tokens.ts';
import { ChoicePair, type Choice } from './Renewal.tsx';
import { shopPage } from './shopFacts.ts';

/** Opens the shop's page and nothing more. We ask once how it went when they are back. */
export function goToShop(what: string, item: ShopItem, { shop, link }: Pick<Price, 'shop' | 'link'>) {
  useJobs.getState().leftToBuy(what);
  Linking.openURL(shopPage(shop, item.query, link ?? null)).catch(() => useJobs.getState().leftToBuy());
}

function choicesFor({ job }: JobCard, t: (typeof jobsCopy)['en-IN']['cards']): [Choice, Choice] {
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

/** What the coach says when the shopping helper has something ready. It goes inside the black card of `Lead`. */
export function JobLead({ card }: { card: JobCard }) {
  const t = jobsCopy[useStore((s) => s.profile.lang)].cards;
  const { job } = card;
  const id = job.kind === 'watch' && !job.asking ? job.id : undefined;
  useEffect(() => {
    if (id) useJobs.getState().told(id);
  }, [id]);
  return (
    <>
      <T size="small" color={night.sub}>{card.why}</T>
      <View style={{ gap: 6 }}>
        <T w="s" color={night.ink} style={{ fontSize: 24, lineHeight: 30, letterSpacing: -0.6 }}>{card.title}</T>
        <T color={night.sub}>{card.body}</T>
      </View>
      <ChoicePair dark choices={choicesFor(card, t)} />
    </>
  );
}
