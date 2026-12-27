# Screenshots of the Live Activity

An iPhone's Dynamic Island can only be checked by looking at it, and the island is drawn by iOS, not by our app. This
UI test drives a simulator and photographs the budget in every place iOS shows it. GitHub runs it in
`.github/workflows/ios.yml` and keeps the pictures as the `ios-screens` artifact.

- `fixtures.ts` writes the budgets to show, worded by the app's own `pillFor()`.
- `make-project.rb` writes the small Xcode project that holds `Screens.swift`.
- The app shows a fixture when launched with `SPENDIQ_CONFIG`. That code is compiled only for the simulator.
- The test also makes the real Shortcuts automation, step by step, and runs "Show my budget" while SpendIQ is closed.
  Whether iOS fires it when an app opens is photographed but not checked, so try that part on a real iPhone.
- It runs on iOS 27, whose Shortcuts app looks different from earlier versions.
