#!/bin/sh
# Talk to SpendIQ in a browser on this computer, with no Sarvam key: sh server/dev/talk.sh, then open http://localhost:8091
# It starts the pretend Sarvam, our own server and the web app, and stops all three with Ctrl-C.
cd "$(dirname "$0")/../.." || exit 1
old() { node -e 'process.exit(+process.versions.node.split(".")[0] >= 22 ? 1 : 0)'; }
# A newer Node from nvm goes in front, and the old one stays behind it: the codex command may live there.
if old; then for d in "$HOME"/.nvm/versions/node/v2[2-9]*/bin; do [ -d "$d" ] && PATH="$d:$PATH"; done; export PATH; fi
if old; then echo 'This needs Node 22 or newer: nvm install 22'; exit 1; fi
trap 'trap - INT TERM EXIT; kill 0' INT TERM EXIT
(cd server && npm run -s pretend) &
(cd server && npm run -s dev:pretend) &
(cd app && EXPO_PUBLIC_COACH_URL=http://localhost:8787 npx expo start --web --port 8091) &
wait
