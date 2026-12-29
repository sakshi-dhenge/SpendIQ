// After `expo export --platform web`: node scripts/preload.mjs <folder> [base path]
// The page would find its letters and its sky only after 1 MB of code has run. Named in the page, they come beside the code.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [dir, base = ''] = process.argv.slice(2);
const files = readdirSync(join(dir, 'assets'), { recursive: true, encoding: 'utf8' }).map((f) => f.split('\\').join('/'));
const one = (r) => { const found = files.filter((f) => r.test(f)); if (found.length !== 1) throw new Error(`${r} matches ${found.length} files`); return `${base}/assets/${found[0]}`; };
// Cloudflare Assets redirects `@` in paths to `%40`, so encode it here to skip the extra round trip.
const font = (name) => `<link rel="preload" as="font" type="font/ttf" crossorigin href="${one(new RegExp(`${name}\\.[0-9a-f]+\\.ttf$`)).replaceAll('@', '%40')}" />`;
const sky = (name) => `<link rel="preload" as="image" href="${one(new RegExp(`sky/${name}\\.[0-9a-f]+\\.webp$`))}" />`;
// Keep evening-clouds.webp (171 KB) off the preload list so it doesn't compete with the main script.
const links = [...['Figtree_400Regular', 'Figtree_500Medium', 'Figtree_600SemiBold'].map(font), sky('evening')];
const page = join(dir, 'index.html');
const html = readFileSync(page, 'utf8');
if (!html.includes('rel="preload"')) writeFileSync(page, html.replace('</head>', `${links.join('\n')}\n</head>`));
