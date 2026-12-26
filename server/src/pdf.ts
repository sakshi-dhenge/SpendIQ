import { ApiError } from './errors.ts';
import type { Clip } from './provider.ts';

/** Extract is billed per page, so an unbounded PDF could drain the shared key in one upload. */
export const MAX_PAGES = 15;
const MAX_INFLATED = 8_000_000;

const MAGIC: [string, number[]][] = [
  ['application/pdf', [0x25, 0x50, 0x44, 0x46, 0x2d]],
  ['image/png', [0x89, 0x50, 0x4e, 0x47]],
  ['image/jpeg', [0xff, 0xd8, 0xff]],
];

/** Trusts the bytes, not the declared type, which phones often get wrong. */
export async function checkDocument(data: Uint8Array<ArrayBuffer>): Promise<Clip> {
  const mime = MAGIC.find(([, magic]) => magic.every((b, i) => data[i] === b))?.[0];
  if (!mime) throw new ApiError(415, 'Send a PDF, PNG or JPEG file.', { retryable: false });
  if (mime === 'application/pdf') {
    // One character per byte, so string positions are byte positions.
    const text = new TextDecoder('latin1').decode(data);
    if (/\/Encrypt\s*(\d+\s+\d+\s+R|<<)/.test(text)) {
      throw new ApiError(422, 'This PDF is locked. Open it, save or print it as a new PDF without a password, and send that.', { retryable: false });
    }
    const pages = await countPages(data, text);
    if (pages === 0) throw new ApiError(422, 'This PDF can’t be opened. Download it again, or send a screenshot.', { retryable: false });
    if (pages > MAX_PAGES) throw new ApiError(413, `This PDF is too long. Send ${MAX_PAGES} pages or fewer.`, { retryable: false });
  }
  return { data, mime };
}

const pagesIn = (text: string) => text.match(/\/Type\s*\/Page(?![A-Za-z])/g)?.length ?? 0;

/** Counts page objects, including those in compressed object streams. Stops once the answer is "too many". */
async function countPages(data: Uint8Array<ArrayBuffer>, text: string): Promise<number> {
  let pages = pagesIn(text);
  let budget = MAX_INFLATED;
  for (const found of text.matchAll(/\/Type\s*\/ObjStm/g)) {
    if (pages > MAX_PAGES || budget <= 0) break;
    const keyword = text.indexOf('stream', found.index);
    if (keyword < 0) break;
    const start = keyword + (text[keyword + 6] === '\r' ? 8 : 7);
    const inflated = await inflate(data.subarray(start, streamEnd(text, found.index, keyword, start)), budget);
    budget -= inflated.length;
    pages += pagesIn(inflated);
  }
  return pages;
}

/** Cloudflare's decompressor throws its output away if any byte follows the data, so the end has to be exact. */
function streamEnd(text: string, inDictionary: number, keyword: number, start: number): number {
  const dictionary = text.slice(text.lastIndexOf('obj', inDictionary), keyword);
  // "/Length 12 0 R" points at another object, so only a plain number counts.
  const length = /\/Length\s+(\d+)\b(?!\s+\d+\s+R\b)/.exec(dictionary)?.[1];
  if (length) return start + Number(length);
  const end = text.indexOf('endstream', start);
  return end - (/\r\n$/.test(text.slice(end - 2, end)) ? 2 : /[\r\n]$/.test(text.slice(end - 1, end)) ? 1 : 0);
}

async function inflate(data: Uint8Array<ArrayBuffer>, limit: number): Promise<string> {
  const decoder = new TextDecoder('latin1');
  const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  let out = '';
  try {
    while (out.length < limit) {
      const { done, value } = await reader.read();
      if (done) break;
      out += decoder.decode(value, { stream: true });
    }
    await reader.cancel();
  } catch {
    // Damaged data. Pages found before the damage still count.
  }
  return out;
}
