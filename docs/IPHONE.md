# SpendIQ on an iPhone

There are two ways. The quick way needs no Mac. The full app adds the budget beside the camera and on the Lock Screen.

You need Node 22.13 or newer on the computer.

## The quick way, with no Mac and no Xcode

Expo Go is a free app that runs SpendIQ straight from this code, and every change you save shows up on the phone.

1. Install Expo Go from the App Store, and sign in with a free Expo account.
2. In `app/`, run `npm install`, then `npx expo login` with the same account, then `npm run go`.
3. Point the iPhone's camera at the QR code. The phone and the computer need the same Wi-Fi. If they can't share one, run
   `npm run go -- --tunnel`.

The budget beside the camera and on the Lock Screen needs the full app, below.

## The full app

Apple runs an app only after someone signs it, so there is nothing to download and open. You need a Mac with Xcode 27, a
cable and an Apple account. A free account works, and the app then runs for 7 days before you install it again.

A person has to do these three steps by hand, whoever does the rest:

1. Open Xcode once, and add your Apple account in its settings, under Accounts.
2. Plug in the iPhone, unlock it and tap Trust.
3. On the iPhone, turn on Settings > Privacy & Security > Developer Mode. The switch appears once the phone has been
   connected to Xcode.

Then, in `app/`:

```bash
npm install
npx expo prebuild -p ios
npm run iphone -- "Name of your iPhone"      # leave the name out to pick from a list
```

If something goes wrong:

- Apple says `com.spendiq.app` is taken: change `bundleIdentifier` in [`app/app.json`](../app/app.json) and run the last
  two commands again.
- The iPhone says the developer isn't trusted: allow it in Settings > General > VPN & Device Management.

## What you have spent, when a food app opens

An iPhone never tells an app which other app is open. So you make one automation, once, in Apple's Shortcuts app:

1. When Swiggy is opened
2. Run immediately
3. "Show my budget"

It needs iOS 17.
