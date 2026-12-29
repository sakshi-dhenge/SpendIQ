import { Buffer } from 'node:buffer';
import { inflateSync } from 'node:zlib';
import { ApiError } from './errors.ts';
import type { Clip } from './provider.ts';

/** Extract is billed per page, so an unbounded PDF could drain the shared key in one upload. */
export const MAX_PAGES = 15;
const MAX_INFLATED = 8_000_000;
const SLASH = '/'.charCodeAt(0);
const E = 'E'.charCodeAt(0);
const T = 'T'.charCodeAt(0);
const HASH = '#'.charCodeAt(0);

const MAGIC: [string, number[]][] = [
  ['application/pdf', [0x25, 0x50, 0x44, 0x46, 0x2d]],
  ['image/png', [0x89, 0x50, 0x4e, 0x47]],
  ['image/jpeg', [0xff, 0xd8, 0xff]],
];

/** Trusts the bytes, not the declared type, which phones often get wrong. */
export async function checkDocument(data: Uint8Array<ArrayBuffer>): Promise<Clip & { pages: number }> {
  const mime = MAGIC.find(([, magic]) => magic.every((b, i) => data[i] === b))?.[0];
  if (!mime) throw new ApiError(415, 'Send a PDF, PNG or JPEG file.', { retryable: false });
  const pages = mime === 'application/pdf' ? countPages(Buffer.from(data.buffer, data.byteOffset, data.byteLength)) : 1;
  if (!pages) throw unreadable();
  if (pages > MAX_PAGES) throw new ApiError(413, `This PDF is too long. Send ${MAX_PAGES} pages or fewer.`, { retryable: false });
  return { data, mime, pages };
}

const unreadable = () => new ApiError(422, 'This PDF can’t be opened. Download it again, or send a screenshot.', { retryable: false });

// PDF names can spell any byte as #xx. The longest name we need is /Encrypt.
const unescapeName = (raw: string) => raw.replace(/#([0-9a-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));

function readName(data: Buffer, at: number) {
  const raw = /^\/[A-Za-z0-9#]+/.exec(data.toString('latin1', at, at + 23))?.[0] ?? '';
  return { name: unescapeName(raw), end: at + raw.length };
}

/** Search the bytes in place. Only dictionaries and compressed objects need decoding, even for a multi-MB scanned page. */
function countPages(data: Buffer, packed = false): number {
  let pages = 0;
  let budget = MAX_INFLATED;
  for (let i = data.indexOf(SLASH); i >= 0; i = data.indexOf(SLASH, i + 1)) {
    const first = data[i + 1];
    if (first !== E && first !== T && first !== HASH) continue;
    const key = readName(data, i);
    if (key.name === '/Encrypt') {
      throw new ApiError(422, 'This PDF is locked. Open it, save or print it as a new PDF without a password, and send that.', { retryable: false });
    }
    if (key.name !== '/Type') continue;
    let at = key.end;
    while (data[at] <= 32 || data[at] === 37) {
      if (data[at] === 37) { // A PDF comment separates tokens just like whitespace.
        while (at < data.length && data[at] !== 10 && data[at] !== 13) at++;
      } else at++;
    }
    const { name } = readName(data, at);
    if (name === '/Page') {
      if (++pages > MAX_PAGES) break;
    } else if (name === '/ObjStm') {
      if (packed || !budget) throw unreadable();
      const keyword = data.indexOf('stream', at);
      const begin = Math.max(0, data.lastIndexOf('obj', i));
      if (keyword < 0 || keyword - begin > 64_000) throw unreadable();
      const dictionary = unescapeName(data.toString('latin1', begin, keyword));
      if (!dictionary.includes('/Filter')) continue; // Unfiltered objects are already visible.
      const start = keyword + (data[keyword + 6] === 13 && data[keyword + 7] === 10 ? 8 : 7);
      const end = streamEnd(data, dictionary, start);
      if (end <= start || end > data.length) throw unreadable();
      let objects: Buffer;
      try {
        objects = inflateSync(data.subarray(start, end), { maxOutputLength: budget });
      } catch {
        throw unreadable();
      }
      budget -= objects.length;
      pages += countPages(objects, true);
      if (pages > MAX_PAGES) break;
      i = end - 1;
    }
  }
  return pages;
}

function streamEnd(data: Buffer, dictionary: string, start: number) {
  // An indirect length such as "/Length 12 0 R" is an object reference.
  const length = /\/Length\s+(\d+)\b(?!\s+\d+\s+R\b)/.exec(dictionary)?.[1];
  if (length) return start + Number(length);
  let end = data.indexOf('endstream', start);
  if (data[end - 1] === 10) end--;
  if (data[end - 1] === 13) end--;
  return end;
}
