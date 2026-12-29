/**
 * A pretend api.sarvam.ai for this computer, so the app can be talked to without a key or credits. It takes the same requests
 * and gives the same shapes, so the server runs exactly as it will with the real one. Models in the developer's own Codex
 * listen and write, and the Mac's own voices speak. Use the sample month with it: what is said goes to that model.
 *
 *   npm run pretend             # then, in another window: npm run dev:pretend
 *   MODEL=gpt-6.2-sol npm run pretend
 */
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { WebSocketServer } from 'ws';
import { shareOf, langOf, LANGS } from '../../app/src/core/langs.ts';
import { nameOf, inLanguage } from '../../app/src/ai/inLanguage.ts';
import { readSearch } from '../src/wire.ts';
import { Codex } from './codex.ts';

const PORT = Number(process.env.PORT || 8790);
/** Sarvam's own tables hold sarvam-105b against GPT-6 Luna: ahead at using tools and following instructions, behind in what it knows. */
const MODEL = process.env.MODEL || 'gpt-6-luna';
const codex = new Codex(MODEL, process.env.EFFORT || 'low');
/** Luna takes a recording and can't hear it. Astra can. */
const EARS = process.env.EARS || 'gpt-6.3-astra';
const ears = new Codex(EARS, 'low');
/** Stands in for the search service, which isn't Sarvam's. */
const SEARCH = process.env.SEARCH || 'gpt-6.2-sol';
const web = new Codex(SEARCH, 'low');
const run = promisify(execFile);
type Body = Record<string, unknown>;
/** What each call was asked and what came back, for dev.html. It is only in memory. */
type Call = { at: number; does: string; by: string; ms: number; asked: string; said: string };
const calls: Call[] = [];
const note = (does: string, by: string, start: number, asked: string, said: string) => { calls.unshift({ at: start, does, by, ms: Date.now() - start, asked, said }); calls.length = Math.min(calls.length, 40); };
type Tool = { function: { name: string } };

const object = (properties: Record<string, object>) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const text = { type: 'string' };

/** About four letters to a token in English, and fewer in Devanagari. Only for a feeling of what the real call would cost. */
const tokens = (s: string) => Math.round([...s].reduce((n, c) => n + (c > '\u007f' ? 0.6 : 0.27), 0));

async function chat(body: Body) {
  const messages = body.messages as { role: string; content: string; tool_calls?: unknown; tool_call_id?: string }[];
  const said = messages.map(m => {
    const data = m.tool_calls || m.role === 'tool' ? JSON.stringify(m) : m.content;
    return `<${m.role}>\n${data}\n</${m.role}>`;
  }).join('\n\n');
  const tools = body.tools as Tool[] | undefined;
  const format = body.response_format as { type?: string; json_schema?: { schema: object } } | undefined;
  const one = body.parallel_tool_calls === false;
  if (tools?.length) {
    const forced = (body.tool_choice as Tool | undefined)?.function?.name;
    const names = tools.map(t => t.function.name).filter(name => !forced || name === forced);
    if (!names.length) throw new Error('Unknown tool choice');
    const calls = {
      type: 'array', minItems: forced || body.tool_choice === 'required' ? 1 : 0, maxItems: one || forced ? 1 : 4,
      items: object({ name: { type: 'string', enum: names }, arguments: text }),
    };
    const choose = forced ? 'Call only ' + forced + ' now.' : one ? 'Choose one call.' : 'Group independent calls, up to four. Call answer alone.';
    const prompt = `<tools>\n${JSON.stringify(tools.map(t => t.function))}\n</tools>\n${said}\n${choose} Return just the next round. "arguments" is a JSON object written as a string matching the tool schema.`;
    const out = JSON.parse(await codex.ask([{ type: 'text', text: prompt }], object({ calls }))) as { calls: { name: string; arguments: string }[] };
    return { prompt, message: { role: 'assistant', content: null, tool_calls: out.calls.map((f, i) => ({ id: `call_${i}`, type: 'function', function: f })) } };
  }
  const schema = format?.type === 'json_schema' ? format.json_schema?.schema : undefined;
  const out = await codex.ask([{ type: 'text', text: schema ? said : `${said}\n\nPut your whole reply in "reply".` }], schema ?? object({ reply: text }));
  return { prompt: said, message: { role: 'assistant', content: schema ? out : (JSON.parse(out) as { reply: string }).reply } };
}

/** The real one gives calibrated odds. This gives a model's guess at them, which is enough to walk the same path. */
async function decide(body: Body) {
  const questions = body.questions as Record<string, { type: string; criteria?: Record<string, string> | string[] }>;
  const options = Object.fromEntries(Object.entries(questions).map(([k, q]) => [k, Array.isArray(q.criteria) ? q.criteria : Object.keys(q.criteria ?? { true: '', false: '' })]));
  const shape = object(Object.fromEntries(Object.entries(options).map(([k, all]) => [k, object({ choice: { type: 'string', enum: all }, sure: { type: 'number' } })])));
  const prompt = `Decide each question about this state. "sure" is the probability, from 0 to 1, that the choice is right.\n<state>${JSON.stringify(body.state)}</state>\n<questions>${JSON.stringify(questions)}</questions>`;
  const out = JSON.parse(await codex.ask([{ type: 'text', text: prompt }], shape)) as Record<string, { choice: string; sure: number }>;
  return { answers: Object.fromEntries(Object.entries(out).map(([k, { choice, sure }]) => {
    const rest = (1 - sure) / Math.max(1, options[k].length - 1);
    return [k, { type: 'choice', choice, confidence: sure, probabilities: Object.fromEntries(options[k].map((o) => [o, o === choice ? sure : rest])) }];
  })) };
}

async function inFolder<T>(work: (path: (name: string) => string) => Promise<T>): Promise<T> {
  const folder = await mkdtemp(join(tmpdir(), 'pretend-sarvam-'));
  try { return await work((name) => join(folder, name)); } finally { await rm(folder, { recursive: true }); }
}

/** Live hearing names Odia as the rest of the world does. */
const hint = (tag: string) => { const lang = langOf(tag); return lang ? `They probably speak ${inLanguage(lang)}.` : `They speak one of ${LANGS.map(nameOf).join(', ')}.`; };
/** Any recording the browser or phone makes, or raw 16 kHz sound from the live socket. */
const hear = (sound: Uint8Array, language: string, raw = false) => inFolder(async (path) => {
  await writeFile(path('in'), sound);
  await run('ffmpeg', ['-v', 'error', ...(raw ? ['-f', 's16le', '-ar', '16000', '-ac', '1'] : []), '-i', path('in'), '-ar', '16000', '-ac', '1', path('said.wav')]);
  const ask = `Write down exactly what is said, each language in its own letters and English words in English. ${hint(language)} An empty string when nobody speaks.`;
  return (JSON.parse(await ears.ask([{ type: 'text', text: ask }, { type: 'localAudio', path: path('said.wav') }], object({ transcript: text }))) as { transcript: string }).transcript;
});

/** The Mac has no voice for Malayalam, Gujarati, Punjabi or Odia, so those stay silent here and the phone's own is used. */
const VOICE: Record<string, string> = { 'en-IN': 'Tara', 'hi-IN': 'Lekha', 'mr-IN': 'Lekha', 'bn-IN': 'Piya', 'ta-IN': 'Vani', 'te-IN': 'Geeta', 'kn-IN': 'Soumya' };
const speak = (body: Body, voice: string) => inFolder(async (path) => {
  await writeFile(path('say.txt'), String(body.text));
  await run('say', ['-v', voice, '-f', path('say.txt'), '-o', path('say.aiff')]);
  await run('ffmpeg', ['-v', 'error', '-i', path('say.aiff'), '-b:a', '64k', path('say.mp3')]);
  return readFile(path('say.mp3'));
});

async function answer(req: IncomingMessage, res: ServerResponse) {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const sent = Buffer.concat(chunks);
  const json = (value: object, status = 200) => res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(value));
  const body = () => JSON.parse(sent.toString()) as Body;
  const start = Date.now();
  const path = req.url!.split('?')[0];
  if (path === '/calls') return res.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' }).end(JSON.stringify(calls));
  if (path === '/search' && req.method === 'POST') {
    let search;
    try { search = readSearch(body()); } catch { return json({ error: 'Invalid query' }, 422); }
    const prompt = `Search the live web once for this public Indian finance query: ${JSON.stringify(search.query)}.
Return up to four real results from that search with exact HTTPS addresses and one plain factual highlight each, under 400 characters.
Prefer official Indian regulators and banks, latest applicable dates first. No guessed links, dates or rates. Return an empty list if unavailable.`;
    const shape = object({ results: { type: 'array', maxItems: 4, items: object({ title: text, url: text, highlights: { type: 'array', items: text }, published_date: text }) } });
    const results = JSON.parse(await web.search(prompt, shape));
    note('Searched the web', SEARCH, start, search.query, JSON.stringify(results));
    return json(results);
  }
  if (path.endsWith('/chat/completions')) {
    const { messages } = body() as { messages: { content: string }[] };
    const { prompt, message } = await chat(body());
    const names = message.tool_calls?.map(t => t.function.name);
    const label = !names?.length ? 'Understand and answer' : names[0] === 'answer' ? 'answered' : 'chose ' + names.join(', ');
    note(label, MODEL, start, messages.at(-1)!.content, message.content ?? JSON.stringify(message.tool_calls));
    const [input, output] = [tokens(prompt), tokens(JSON.stringify(message))];
    json({ id: 'pretend', model: body().model, choices: [{ index: 0, message, finish_reason: message.tool_calls ? 'tool_calls' : 'stop' }], usage: { prompt_tokens: input, completion_tokens: output, total_tokens: input + output, completion_tokens_details: { reasoning_tokens: 0 } } });
    console.log(`${path}  ${Date.now() - start} ms  about ${input} tokens in, ${output} out, ₹${((input * 10 + output * 25) / 1e6).toFixed(3)} on Sarvam`);
    return;
  }
  if (path === '/v2/systemone') json(await decide(body()));
  else if (path === '/speech-to-text') {
    const form = await new Response(new Uint8Array(sent), { headers: { 'content-type': req.headers['content-type']! } }).formData();
    const transcript = await hear(new Uint8Array(await (form.get('file') as File).arrayBuffer()), String(form.get('language_code')));
    note('Hear', EARS, start, 'A recording', transcript);
    json({ transcript });
  } else if (path === '/text-lid') {
    const input = String(body().input);
    const own = LANGS.find((l) => l !== 'en-IN' && shareOf(input, l) > 0.5);
    const guess = own ?? (JSON.parse(await codex.ask([{ type: 'text', text: `Which language is this, typed in English letters? ${JSON.stringify(input)}` }], object({ lang: { type: 'string', enum: LANGS } }))) as { lang: string }).lang;
    note('Name the language', own ? 'its letters' : MODEL, start, input, guess);
    json({ request_id: 'pretend', language_code: guess, script_code: own ? null : 'Latn' });
  } else if (path === '/text-to-speech/stream') {
    const voice = VOICE[String(body().language_code)];
    if (!voice) return json({ error: { message: 'The Mac has no voice for this language', code: 'invalid_request_error' } }, 400);
    const sound = await speak(body(), voice);
    note('Speak', 'the Mac’s voice', start, String(body().text), 'Sound');
    res.writeHead(200, { 'content-type': 'audio/mpeg' }).end(sound);
  }
  else return json({ error: { message: `The pretend Sarvam has no ${path}`, code: 'not_found_error' } }, 404);
  console.log(`${path}  ${Date.now() - start} ms`);
}

const server = createServer((req, res) => void answer(req, res).catch((e: Error) => {
  console.log(`${req.url}  failed: ${e.message}`);
  if (!res.headersSent) res.writeHead(500, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ error: { message: e.message, code: 'internal_server_error' } }));
}));
/** Words arrive once, at the end: a model can't be asked every half second. */
new WebSocketServer({ server, path: '/speech-to-text-realtime/ws' }).on('connection', (phone, req) => {
  const language = new URL(req.url!, 'http://localhost').searchParams.get('language_code') ?? 'hi-IN';
  const sound: Buffer[] = [];
  phone.on('message', async (data, binary) => {
    if (binary) return void sound.push(data as Buffer);
    if (!String(data).includes('"end"')) return;
    const said = await hear(Buffer.concat(sound), language, true).catch(() => '');
    phone.send(JSON.stringify({ event: 'transcript.final', text: said }));
    phone.send(JSON.stringify({ event: 'session.end' }));
  });
});
// This computer only: it spends the developer's own allowance.
server.listen(PORT, '127.0.0.1', () => console.log(`Pretend Sarvam on http://127.0.0.1:${PORT}, with ${MODEL}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { for (const x of [codex, ears, web]) x.close(); process.exit(0); });
