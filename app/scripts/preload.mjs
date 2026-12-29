// After `expo export --platform web`: node scripts/preload.mjs <folder> [base path]
// The page would find its letters and its sky only after 1 MB of code has run. Named in the page, they come beside the code.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [dir, base = ''] = process.argv.slice(2);
const files = readdirSync(join(dir, 'assets'), { recursive: true, encoding: 'utf8' }).map((f) => f.split('\\').join('/'));
const one = (r) => { const found = files.filter((f) => r.test(f)); if (found.length !== 1) throw new Error(`${r} matches ${found.length} files`); return `${base}/assets/${found[0]}`; };
const font = (name) => `<link rel="preload" as="font" type="font/ttf" crossorigin href="${one(new RegExp(`${name}\\.[0-9a-f]+\\.ttf$`))}" />`;
const sky = (name, look) => `<link rel="preload" as="image" media="(prefers-color-scheme: ${look})" href="${one(new RegExp(`sky/${name}\\.[0-9a-f]+\\.webp$`))}" />`;
const links = [...['Figtree_400Regular', 'Figtree_500Medium', 'Figtree_600SemiBold'].map(font), sky('evening', 'light'), sky('evening-clouds', 'light'), sky('night', 'dark'), sky('night-clouds', 'dark')];
const page = join(dir, 'index.html');
const html = readFileSync(page, 'utf8');
if (!html.includes('rel="preload"')) writeFileSync(page, html.replace('</head>', `${links.join('\n')}\n</head>`));
