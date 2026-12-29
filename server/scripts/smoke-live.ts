/** Calls each Sarvam product once with made-up input, about ₹1.20 in all. Run: npm run smoke, or npm run smoke -- agent thinking for some of them. */
import { brief } from '../evals/brief.ts';
import { LiveProvider, NO_THINKING } from '../src/live.ts';
import type { Clip, Provider } from '../src/provider.ts';
import { Sarvam } from '../src/sarvam.ts';
import { localAddress } from '../src/settings.ts';

const base = localAddress(process.env.SARVAM_URL);
const key = base ? '' : process.env.SARVAM_API_KEY?.trim() ?? '';
if (!key && !base) {
  console.error('Set SARVAM_API_KEY in server/.env or the environment, then run this again.');
  process.exit(2);
}

const sarvam = new Sarvam(key, { base });
const provider: Provider = new LiveProvider(sarvam);
const categories = [{ id: 'food', name: 'Food' }, { id: 'groceries', name: 'Groceries' }, { id: 'travel', name: 'Travel' }];
const wanted = process.argv.slice(2).map(s => s.toLowerCase());
let failures = 0;

/** `ok` checks the answer itself: the live provider hides some model failures behind its fallback. */
async function run<T>(product: string, call: () => Promise<T>, ok: (value: T) => boolean, show = (value: T) => JSON.stringify(value)): Promise<T | undefined> {
  if (wanted.length && !wanted.some(w => product.toLowerCase().includes(w))) return undefined;
  const start = performance.now();
  try {
    const value = await call();
    const pass = ok(value);
    if (!pass) failures++;
    console.log(`${pass ? 'PASS' : 'FAIL'}  ${product.padEnd(34)} ${Math.round(performance.now() - start)} ms  ${show(value)}`);
    return value;
  } catch (error) {
    failures++;
    console.log(`FAIL  ${product.padEnd(34)} ${Math.round(performance.now() - start)} ms  ${(error as Error).message}`);
    return undefined;
  }
}

async function record(text: string): Promise<{ clip: Clip; firstByteMs: number }> {
  const start = performance.now();
  const reader = (await provider.speak(text, 'en-IN'))!.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let firstByteMs = 0;
  for (let read = await reader.read(); !read.done; read = await reader.read()) {
    firstByteMs ||= Math.round(performance.now() - start);
    chunks.push(new Uint8Array(read.value));
  }
  return { clip: { data: new Uint8Array(await new Blob(chunks).arrayBuffer()), mime: 'audio/mpeg' }, firstByteMs };
}

function samplePdf(): Clip {
  const lines = ['SMART BAZAAR', 'Bill date: 24 Dec 2026  19:42', 'Basmati rice 5 kg    540.00', 'Toor dal 1 kg        144.00', 'TOTAL PAID INR       684.00'];
  const text = `BT /F1 16 Tf 60 760 Td 28 TL ${lines.map((l) => `(${l}) Tj T*`).join(' ')} ET`;
  const objects = [
    '<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',
    `<</Length ${text.length}>>stream\n${text}\nendstream`, '<</Type/Font/Subtype/Type1/BaseFont/Courier>>',
  ];
  let out = '%PDF-1.4\n';
  const offsets = objects.map((o, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj${o}endobj\n`;
    return `${String(at).padStart(10, '0')} 00000 n \n`;
  });
  const xref = out.length;
  out += `xref\n0 6\n0000000000 65535 f \n${offsets.join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;
  return { data: new Uint8Array(new TextEncoder().encode(out)), mime: 'application/pdf' };
}

const said = await run('Bulbul v4 Flash (speech)', () => record('Chicken biryani, five hundred rupees.'), (r) => r.clip.data.length > 1000, (r) => `first sound after ${r.firstByteMs} ms, ${r.clip.data.length} bytes`);
if (said) await run('Saaras v4 (hear)', () => provider.hear(said.clip, 'en-IN'), r => /biryani/i.test(r.heard));
await run('Sarvam 105B (typed purchase)', async () => {
  // Hinglish the offline parser can't add up, so a right answer can only come from the model.
  return provider.understand('do plate momos dhai sau mein', 'hi-IN', categories);
}, (r) => r.amount === 250 && r.categoryId === 'food');
await run('Sarvam 105B (thinking is off)', async () => {
  const reply = await fetch((base ?? 'https://api.sarvam.ai') + '/v2/chat/completions', {
    method: 'POST', redirect: 'manual', headers: { ...(key && { 'api-subscription-key': key }), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'sarvam-105b', reasoning_effort: NO_THINKING, max_tokens: 300, messages: [{ role: 'user', content: 'Is 750 more than 90 + 640?' }],
      // Every call we make asks for a schema or a tool. Without one it thinks, whatever reasoning_effort says.
      response_format: { type: 'json_schema', json_schema: { name: 'reply', strict: true, schema: { type: 'object', properties: { yes: { type: 'boolean' } }, required: ['yes'], additionalProperties: false } } },
    }),
  });
  const { choices, usage } = await reply.json() as { choices?: { message: { reasoning_content?: string | null } }[]; usage?: object };
  return { status: reply.status, thought: !!choices?.[0]?.message.reasoning_content, usage };
}, (r) => r.status === 200 && !r.thought);
await run('Sarvam 105B (setup answer)', () => provider.answer('फेब्रुवारीपर्यंत गोव्याला जायचंय, बावीस हजार', 'mr-IN', 'goal'),
  (r) => r.answer?.goal.name === 'गोवा' && r.answer.goal.amount === 22000 && r.answer.goal.month === 2);
await run('Sarvam 105B (agent)', () => provider.agent({ heard: 'Break down food by place', lang: 'en-IN', brief, steps: [] }), (r) => 'calls' in r && r.calls.some(({ name, args }) => {
  const { as, by, budget } = args as { as?: string; by?: string; budget?: string };
  return name === 'look' && as === 'split' && by === 'place' && budget === 'food';
}));
await run('Sarvam Prism (category)', () => sarvam.decide('Auto to the station', { q: { type: 'choice', criteria: { food: 'Food', travel: 'Travel' } } }), (r) => r.q?.choice === 'travel');
await run('Document AI Extract (receipt)', () => provider.readDocument(samplePdf(), 'receipt', categories), (r) => r.spends[0]?.amount === 684 && r.spends[0].at.startsWith('2026-12-24'));

console.log(failures ? `${failures} failed` : 'All passed');
process.exit(failures ? 1 : 0);
