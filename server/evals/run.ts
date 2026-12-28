/** Merchant names: `npm run eval:places`, and `npm run eval:places -- --live` to send what is left over to Sarvam. */
import { LiveProvider } from '../src/live.ts';
import { Sarvam } from '../src/sarvam.ts';
import { localAddress } from '../src/settings.ts';
import { evaluatePlaces } from './places.ts';

const live = process.argv.includes('--live');
const base = live ? localAddress(process.env.SARVAM_URL) : undefined;
const key = live && !base ? process.env.SARVAM_API_KEY?.trim() ?? '' : '';
if (live && !key && !base) {
  console.error('--live needs SARVAM_API_KEY or a local SARVAM_URL. Nothing was sent.');
  process.exit(2);
}
await evaluatePlaces(live ? new LiveProvider(new Sarvam(key, { base })) : undefined);
