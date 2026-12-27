#!/bin/bash
# Everything that must hold before a push, side by side: `npm run check`.
cd "$(dirname "$0")/.." || exit 1
logs=$(mktemp -d)
run() {
  local name=$1 from=$SECONDS; shift
  if "$@" > "$logs/$name" 2>&1; then echo "ok    $name, $((SECONDS - from))s"; return; fi
  echo "FAIL  $name, $((SECONDS - from))s"
  grep -E '^not ok|error TS|Broken|Below' "$logs/$name" | head -8
  echo "      all of it: $logs/$name"
  touch "$logs/failed"
}
run types npx tsc --noEmit &
run tests npm test &
run sim npm run -s sim &
(cd ../server && run server-types npx tsc --noEmit; run server-tests npm test) &
wait
[ ! -e "$logs/failed" ]
