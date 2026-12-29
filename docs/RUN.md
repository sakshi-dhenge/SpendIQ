# Running and building SpendIQ

This page holds the full local setup moved out of the [README](../README.md#run-it-yourself).

Requires **Node 22.18 or newer** (22.19 or newer for Cloudflare Wrangler commands).

## Browser alone (no server, no AI)

```bash
cd app
npm install
npm run web
```

Open the URL in a wide browser window to get the guided tour, the interactive phone and the demo food screen. The phone's offline reader answers typed questions.

## Browser with the local stand-in (no Sarvam key)

```bash
(cd app && npm install)
(cd server && npm install)
sh server/dev/talk.sh
```

Then open `http://localhost:8091/dev/dev.html` in Chrome.

- Choose whose money to inspect: the sample month, or one of five invented people with three months of payments each.
- The page logs every AI call, including what was sent and what came back.
- Answers are written by default. Run `VOICE=1 sh server/dev/talk.sh` to speak them using the Mac's own voice.

This script starts a local stand-in for Sarvam, our server and the web app. The stand-in requires a Mac, `ffmpeg`, and its own sign-in (see [`server/README.md`](../server/README.md#talk-to-it-on-a-laptop-without-a-sarvam-key)). Use it with invented data only, because inputs go to that stand-in model.

## Server with a Sarvam API key

In `server/`:

```bash
npm install
cp .env.example .env   # set SARVAM_MODE=live and SARVAM_API_KEY
npm run smoke          # tests each Sarvam product with invented data
npm run dev            # starts the server on http://localhost:8787
```

[`server/README.md`](../server/README.md) documents all environment variables, evaluation scripts, daily rupee caps and Cloudflare Workers deployment.

## On Android

Requires a Mac with JDK 17 and the Android SDK. In `app/`, after `npm install`:

```bash
npm run phone                  # builds the latest commit, installs over cable or Wi-Fi, and keeps app data
npm run phone -- HEAD share    # builds a shareable APK without installing it
```

There are two Android build variants:

- **Personal build (`SPENDIQ_SMS=1`):** Installed by cable for your own phone; can read bank SMS messages after you grant permission.
- **Share build (default):** Asks for no SMS permission, because Google can block sideloaded APKs that request it.

When switching variants manually, run `prebuild` again so permissions update:

```bash
npx expo prebuild -p android                 # share build: no SMS permission
SPENDIQ_SMS=1 npx expo prebuild -p android   # personal build: can read bank messages
npm run android
```

Notes for Android builds:
- **Bank messages:** Work only with your own spends (not the sample month). Choose a language on the first screen and approve the SMS prompt when asked.
- **Bank emails:** Follow the three Google setup steps in [`docs/GMAIL.md`](GMAIL.md).
- **Connecting to AI:** A build calls a server only if `EXPO_PUBLIC_COACH_URL` was set to the server's address at build time. Without it, the phone's offline reader answers.

## On an iPhone

See [`docs/IPHONE.md`](IPHONE.md) for both paths: running quickly in Expo Go with no Mac, or building the full app with Xcode to get the budget capsule beside the camera and on the Lock Screen.

## Checks before pushing

Run `npm run check` inside `app/`. It runs TypeScript typechecks and all unit tests for both `app/` and `server/` in parallel, along with the [90-day simulation of thirteen invented people](../app/sim/README.md).
