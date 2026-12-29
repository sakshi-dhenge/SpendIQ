#!/bin/bash
# Puts the newest commit on your Android phone and keeps its data: `npm run phone`. A commit can be named: `npm run phone -- abc123`.
# `npm run phone -- HEAD share` makes the APK to give to others instead. It asks for no SMS permission and isn't installed.
# It builds in a copy of its own, so half-finished edits never reach the phone and only what changed is built again.
set -e
repo=$(cd "$(dirname "$0")/../.." && pwd)
copy=${SPENDIQ_BUILDS:-$HOME/.cache/spendiq}
export ANDROID_HOME=${ANDROID_HOME:-$HOME/Library/Android/sdk} JAVA_HOME=${JAVA_HOME:-$(/usr/libexec/java_home -v 17)}
adb=$ANDROID_HOME/platform-tools/adb

[ -d "$copy/repo" ] || git clone -q --local "$repo" "$copy/repo"
commit=$(git -C "$repo" rev-parse "${1:-HEAD}")
cd "$copy/repo"
git fetch -q "$repo" "$commit" 2>/dev/null || git fetch -q origin
git checkout -q --detach "$commit"
cd app
cmp -s package-lock.json node_modules/.from || { npm ci --prefer-offline --no-audit --no-fund && cp package-lock.json node_modules/.from; }

# Our server's address goes into the app. Set it empty for an app that answers alone.
export EXPO_PUBLIC_COACH_URL=${EXPO_PUBLIC_COACH_URL-https://spendiq-server.spendiq-server.workers.dev}
name=spendiq; [ "$2" = share ] || { name=spendiq-sms; export SPENDIQ_SMS=1; }
SPENDIQ_BUILD=$(git rev-list --count HEAD); export SPENDIQ_BUILD
apk=$copy/$name-$(git rev-parse --short HEAD).apk
npx expo prebuild -p android --no-install > "$copy/log" 2>&1
# Four workers and a low priority leave the Mac usable. Lint is for the Play Store.
(cd android && nice -n 10 ./gradlew :app:createBundleReleaseJsAndAssets --rerun :app:assembleRelease -PreactNativeArchitectures=arm64-v8a --max-workers=4 --build-cache --console=plain \
  -x lintVitalAnalyzeRelease -x lintVitalReportRelease -x lintVitalRelease) >> "$copy/log" 2>&1 || { grep -E 'error|What went wrong' -A4 "$copy/log" | tail -20; exit 1; }
# Older ones of the same kind can always be built again.
find "$copy" -maxdepth 1 -name "$name-[0-9a-f]*.apk" -delete
cp android/app/build/outputs/apk/release/app-release.apk "$apk"
echo "built $apk in ${SECONDS}s"
[ "$2" = share ] && exit

connected() { "$adb" devices | awk '$2 == "device" { print $1; exit }'; }
phone=$(connected)
# A phone paired over Wi-Fi drops off when it sleeps, and answers again at the address it announces.
[ -n "$phone" ] || { "$adb" mdns services | awk '/_adb-tls-connect/ { print $NF }' | while read -r at; do "$adb" connect "$at"; done; phone=$(connected); } > /dev/null
[ -n "$phone" ] || { echo "No phone is connected. Run this again when it is."; exit 1; }
"$adb" -s "$phone" install --no-streaming -r "$apk" | tail -1
there=$("$adb" -s "$phone" shell 'md5sum $(pm path com.spendiq.app | sed s/package://)' | cut -c1-32)
[ "$there" = "$(md5 -q "$apk")" ] || { echo "The phone still has the old one."; exit 1; }
echo "on the phone in ${SECONDS}s: $(git log -1 --format='%h %s')"
