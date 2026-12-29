#!/bin/sh
# Usage: sh app/sim/site.sh path/to/vm-try.sh
set -eu
runner=${1:?Pass the path to vm-try.sh}
export R=$(git rev-parse --show-toplevel) SLOT=${SLOT:-site}
cd "$R"
out=$(mktemp -d "${TMPDIR:-/tmp}/spendiq-site.XXXXXX")
unset BASE URL
sh "$runner" build
SEND="$(echo app/assets/sky/*.webp)" sh "$runner" shot app/sim/site.mjs "$out"
cp "$out/look.webp" docs/look.webp
for picture in evening night shop upi ask goal calendar story; do
  cp "$out/$picture.webp" site/img/
done
cp "$out/share.jpg" site/img/
