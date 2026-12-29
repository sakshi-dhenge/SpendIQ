// After preload.mjs: node scripts/near.mjs <folder> <address of the same script files on a network close to the visitor>
// From many Indian connections our own host answers from Europe, where 0.7 MB of code took between 1 and 7 seconds. The page
// asks the near copy for its first files, checks each against its fingerprint, and takes our own copy when one is late, wrong or missing.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [dir, near] = process.argv.slice(2);
const OWN = '/_expo/static/js/web/';
const page = join(dir, 'index.html');
const html = readFileSync(page, 'utf8');
const tag = /<script src="\/_expo\/static\/js\/web\/([^"]+)" defer><\/script>/g;
const files = [...html.matchAll(tag)].map(([, name]) => [name, 'sha384-' + createHash('sha384').update(readFileSync(join(dir, OWN, name))).digest('base64')]);
if (files.length < 2 || !/^https:\/\/[\w./@-]+\/$/.test(near ?? '')) throw new Error('No scripts in the page, or no address');
const setup = readdirSync(join(dir, OWN)).find((f) => /^setup-[0-9a-f]+\.js$/.test(f));

function start(near, own, files) {
  var late = new AbortController();
  var timer = setTimeout(function () { late.abort(); }, 3000);
  var waiting = files.length;
  // Only the first byte has a time limit. A slow line that has begun is not made to begin again.
  var got = files.map(function (f) {
    return fetch(near + f[0], { integrity: f[1], signal: late.signal, credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw 0;
      if (!--waiting) clearTimeout(timer);
      return r.arrayBuffer();
    });
  });
  function put(from) {
    files.forEach(function (f) {
      var s = document.createElement('script');
      s.async = false;
      s.defer = true;
      if (from === near) { s.crossOrigin = 'anonymous'; s.integrity = f[1]; }
      s.src = from + f[0];
      document.body.appendChild(s);
    });
  }
  function ready(then) { if (document.readyState === 'loading') addEventListener('DOMContentLoaded', then); else then(); }
  Promise.all(got).then(function () { ready(function () { put(near); }); }, function () { clearTimeout(timer); sessionStorage.setItem('far', 1); ready(function () { put(own); }); });
}

// Where the near copy failed once, or a file was missing, our own is used until the tab is closed.
const script = `<script>(${start.toString().replace(/\n\s*\/\/.*$/gm, '').replace(/\n\s*/g, ' ')})(sessionStorage.getItem('far') || +sessionStorage.getItem('tries') ? '${OWN}' : '${near}', '${OWN}', ${JSON.stringify(files)});</script>`;
const hints = [`<link rel="preconnect" href="${new URL(near).origin}" crossorigin />`, setup && `<link rel="preload" as="script" href="${OWN}${setup}" />`].filter(Boolean).join('\n');
writeFileSync(page, html.replace(tag, '').replace('</head>', () => `${hints}\n${script}\n</head>`));
console.log(`${files.length} files from ${new URL(near).host}`);
