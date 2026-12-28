/** Where a plan is managed. Every link was opened from the service's own help pages on 27 December 2026. */
export type Service = {
  id: string;
  name: string;
  /** How the payee appears in bank messages and statements. */
  words: string[];
  /** The Android app, to learn when it was last opened. */
  pkg?: string;
  cancel: string;
  /** Bills for many different plans, and for one-off purchases too. */
  store?: boolean;
};

const PLAY = 'https://play.google.com/store/account/subscriptions';
const APPLE = 'https://apps.apple.com/account/subscriptions';

/** The first match wins, so a service sold by Google or Apple comes before the store itself. */
export const SERVICES: Service[] = [
  { id: 'netflix', name: 'Netflix', words: ['netflix'], pkg: 'com.netflix.mediaclient', cancel: 'https://www.netflix.com/cancelplan' },
  { id: 'jiohotstar', name: 'JioHotstar', words: ['jiohotstar', 'jio hotstar', 'hotstar', 'disney hotstar', 'novi digital'], pkg: 'in.startv.hotstar', cancel: 'https://help.hotstar.com/in/en/support/solutions/articles/61000278411-How-Do-I-Cancel-My-Subscription-' },
  { id: 'primevideo', name: 'Prime Video', words: ['prime video', 'primevideo', 'amazon prime', 'amazonprime'], pkg: 'com.amazon.avod.thirdpartyclient', cancel: 'https://www.primevideo.com/settings' },
  { id: 'spotify', name: 'Spotify', words: ['spotify'], pkg: 'com.spotify.music', cancel: 'https://www.spotify.com/account/overview/' },
  // YouTube's own app hides this page, and Google's help adds noapp to reach it.
  { id: 'youtube', name: 'YouTube', words: ['youtube', 'google youtube'], pkg: 'com.google.android.youtube', cancel: 'https://www.youtube.com/paid_memberships?noapp=1' },
  { id: 'sonyliv', name: 'SonyLIV', words: ['sonyliv', 'sony liv'], pkg: 'com.sonyliv', cancel: 'https://www.sonyliv.com/cancelsubscription' },
  { id: 'zee5', name: 'ZEE5', words: ['zee5', 'zee 5'], pkg: 'com.graymatrix.did', cancel: 'https://helpcenter.zee5.com/portal/en/kb/articles/how-do-i-cancel-auto-renewal-of-my-subscription' },
  { id: 'googleone', name: 'Google One', words: ['google one', 'googleone', 'google storage'], pkg: 'com.google.android.apps.subscriptions.red', cancel: 'https://one.google.com/settings' },
  { id: 'applemusic', name: 'Apple Music', words: ['apple music'], pkg: 'com.apple.android.music', cancel: APPLE },
  { id: 'appletv', name: 'Apple TV', words: ['apple tv'], pkg: 'com.apple.atve.androidtv.appletv', cancel: APPLE },
  { id: 'apple', name: 'Apple', words: ['apple services', 'apple com bill', 'apple media services', 'apple india services', 'itunes'], cancel: APPLE, store: true },
  { id: 'googleplay', name: 'Google Play', words: ['google play', 'googleplay', 'playstore', 'play store'], cancel: PLAY, store: true },
];

/** Joined names, as in "netflixupi@axb". Shorter ones would match other payees. */
const JOINABLE = 6;

export const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();

const serviceCache = new Map<string, Service | undefined>();

export function serviceFor(payee: string): Service | undefined {
  if (serviceCache.has(payee)) return serviceCache.get(payee);
  const said = ` ${plain(payee)} `;
  const found = SERVICES.find((s) => s.words.some((w) => said.includes(` ${w} `) || (w.length >= JOINABLE && said.includes(` ${w}`))));
  if (serviceCache.size > 2000) serviceCache.clear();
  serviceCache.set(payee, found);
  return found;
}

/** UPI apps that can hold an AutoPay mandate. The one used last is most likely the person's own. */
export const UPI_APPS = [
  { pkg: 'com.google.android.apps.nbu.paisa.user', name: 'Google Pay' },
  { pkg: 'com.phonepe.app', name: 'PhonePe' },
  { pkg: 'net.one97.paytm', name: 'Paytm' },
  { pkg: 'in.org.npci.upiapp', name: 'BHIM' },
] as const;
