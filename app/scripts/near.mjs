// After preload.mjs: node scripts/near.mjs <folder> [address of the same folder on a network close to the visitor]
// From many Indian connections our own host answers from Europe and loses packets on the way: 100 KB of small files took up to 9
// seconds there, and 0.7 MB took 0.1 from a network with servers in India. So the page takes everything but itself from the near copy.
//   without an address: prepares the scripts, so they ask wherever `nearBy` points, and prints the files to publish
//   with an address:    names it in the page
// What the first screen needs is checked against its fingerprint. When any of it is late, wrong or missing, the whole page uses our own copy.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [dir, near] = process.argv.slice(2);
const JS = '/_expo/static/js/web/';
const page = join(dir, 'index.html');
const html = readFileSync(page, 'utf8');
const list = (at) => readdirSync(join(dir, at), { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name).slice(join(dir).length).split('\\').join('/'));
const scripts = list(JS).filter((f) => f.endsWith('.js'));
const tag = /<script src="(\/_expo\/static\/js\/web\/[^"]+)" defer><\/script>/g;
const first = [...html.matchAll(tag)].map(([, f]) => f);
if (first.length < 2) throw new Error('No scripts in the page');

if (!near) {
  // Work on all of them before writing any, so a build is never half changed.
  const loader = /(\w)\.src=(\w)(,\w&&0!==\1\.src\.indexOf\(window\.location\.origin)/g;
  let loaders = 0;
  const changed = scripts.map((f) => [f, readFileSync(join(dir, f), 'utf8')
    .replace(/"(\/assets\/[^"\\]+)"(?!:)/g, '(globalThis.nearBy+"$1")')
    .replace(loader, (_, s, url, rest) => { loaders++; return `globalThis.nearScript(${s},${url})${rest}`; })]);
  if (loaders !== 1) throw new Error(`Expo's loader of later screens was found ${loaders} times`);
  for (const [f, code] of changed) writeFileSync(join(dir, f), code);
  console.log([...scripts, ...list('/assets')].join('\n'));
  process.exit(0);
}

if (!/^https:\/\/[\w./@-]+[^/]$/.test(near)) throw new Error('Not an address');
const all = list('/assets');
const one = (from, r) => { const found = from.filter((f) => r.test(f)); if (found.length !== 1) throw new Error(`${r} matches ${found.length} files`); return found[0]; };
const needs = [one(scripts, /\/setup-[0-9a-f]+\.js$/), ...['400Regular', '500Medium', '600SemiBold'].map((w) => one(all, new RegExp(`/Figtree_${w}\\.[0-9a-f]+\\.ttf$`)))];
const sky = ['evening', 'evening-clouds'].map((n) => one(all, new RegExp(`/sky/${n}\\.[0-9a-f]+\\.webp$`)));
const print = (f) => 'sha384-' + createHash('sha384').update(readFileSync(join(dir, f))).digest('base64');
const prints = Object.fromEntries([...new Set([...first, ...needs, ...scripts.filter((f) => /\/later-/.test(f))])].map((f) => [f, print(f)]));

function start(near, prints, first, needs, sky) {
  var lost = {};
  globalThis.nearBy = near;
  // Every script goes through here, the later screens too. One that fails is asked for again from our own copy.
  globalThis.nearScript = function (s, file) {
    if (nearBy && prints[file] && !lost[file]) {
      s.crossOrigin = 'anonymous';
      s.integrity = prints[file];
      s.addEventListener('error', function () { lost[file] = 1; });
      s.src = nearBy + file;
    } else s.src = file;
  };
  function run() {
    first.forEach(function (file) {
      var s = document.createElement('script');
      s.async = false;
      s.defer = true;
      nearScript(s, file);
      document.body.appendChild(s);
    });
  }
  function ready() { if (document.readyState === 'loading') addEventListener('DOMContentLoaded', run); else run(); }
  if (!near) return ready();
  var files = first.concat(needs);
  var waiting = files.length;
  var late = new AbortController();
  // Only the first byte has a time limit. A slow line that has begun is not made to begin again.
  var timer = setTimeout(function () { late.abort(); }, 3000);
  function ask(file) { return fetch(near + file.replace(/\/@/g, '/%40'), { integrity: prints[file], signal: late.signal, credentials: 'same-origin' }); }
  Promise.all(files.map(function (file) {
    return ask(file).then(function (r) {
      if (!r.ok) throw 0;
      if (!--waiting) clearTimeout(timer);
      return r.arrayBuffer();
    });
  })).then(ready, function () {
    clearTimeout(timer);
    globalThis.nearBy = '';
    sessionStorage.setItem('far', 1);
    ready();
  });
  sky.forEach(function (file) { new Image().src = near + file; });
}

// Where the near copy failed once, or a file was missing, our own is used until the tab is closed.
const small = start.toString().replace(/\n\s*\/\/.*$/gm, '').replace(/\n\s*/g, ' ');
const script = `<script>(${small})(sessionStorage.getItem('far') || +sessionStorage.getItem('tries') ? '' : '${near}', ${JSON.stringify(prints)}, ${JSON.stringify(first)}, ${JSON.stringify(needs)}, ${JSON.stringify(sky)});</script>`;
writeFileSync(page, html.replace(/<link rel="preload"[^>]*>\n?/g, '').replace(tag, '').replace('</head>', () => `<link rel="preconnect" href="${new URL(near).origin}" crossorigin />\n${script}\n</head>`));
console.log(`${files(first, needs, sky)} files of the first screen from ${new URL(near).host}`);
function files(...x) { return x.flat().length; }
