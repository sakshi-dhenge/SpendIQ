#!/bin/sh
# Talk to SpendIQ in a browser on this computer, with no Sarvam key: sh server/dev/talk.sh, then open http://localhost:8091/dev/dev.html
# It starts the pretend Sarvam, our own server and the web app, and stops all three with Ctrl-C.
# Answers are only written. To hear them too: VOICE=1 sh server/dev/talk.sh
cd "$(dirname "$0")/../.." || exit 1
old() { node -e 'process.exit(+process.versions.node.split(".")[0] >= 22 ? 1 : 0)'; }
# A newer Node from nvm goes in front, and the old one stays behind it: the codex command may live there.
if old; then for d in "$HOME"/.nvm/versions/node/v2[2-9]*/bin; do [ -d "$d" ] && PATH="$d:$PATH"; done; export PATH; fi
if old; then echo 'This needs Node 22 or newer: nvm install 22'; exit 1; fi

# Five invented people from the simulation, made once. Delete the file to make them again.
mkdir -p app/public/dev && cp server/dev/dev.html app/public/dev/
if [ ! -s app/public/dev/people.json ]; then
  echo 'Making five people to try it with, about 20 seconds'
  made=$(mktemp -d)
  live() { (cd app && TZ=Asia/Kolkata node --disable-warning=ExperimentalWarning --disable-warning=MODULE_TYPELESS_PACKAGE_JSON sim/browser.ts "$1" > "$made/$2") < /dev/null; }
  live Salaried 1 & a=$!; live Couple 2 & b=$!; live Freelancer 3 & c=$!; wait $a $b $c
  live Student 4 & a=$!; live 'Deep in EMIs' 5 & b=$!; wait $a $b
  node -e 'const fs=require("fs"),d=process.argv[1];fs.writeFileSync("app/public/dev/people.json",JSON.stringify([1,2,3,4,5].map(n=>JSON.parse(fs.readFileSync(d+"/"+n,"utf8")))))' "$made"
fi

trap 'trap - INT TERM EXIT; kill 0' INT TERM EXIT
[ -n "$VOICE" ] || export EXPO_PUBLIC_QUIET=1
(cd server && npm run -s pretend) &
(cd server && npm run -s dev:pretend) &
(cd app && EXPO_PUBLIC_COACH_URL=http://localhost:8787 npx expo start --web --port 8091 --clear) &
wait
