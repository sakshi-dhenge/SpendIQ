import XCTest

/// Photographs the budget in the Dynamic Island and on the Lock Screen. See README.md.
final class Screens: XCTestCase {
  private struct Fixture: Decodable { let name, category, config, label, detail: String }

  private let app = XCUIApplication(bundleIdentifier: "com.spendiq.app")
  private let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
  private let shortcuts = XCUIApplication(bundleIdentifier: "com.apple.shortcuts")
  private let shop = XCUIApplication(bundleIdentifier: "com.apple.DocumentsApp")
  private var step = 0
  private let folder = URL(fileURLWithPath: ProcessInfo.processInfo.environment["SCREENS_DIR"]!)

  private var fixtures: [Fixture] {
    get throws { try JSONDecoder().decode([Fixture].self, from: Data(contentsOf: folder.appendingPathComponent("fixtures.json"))) }
  }

  override func setUp() { continueAfterFailure = false }

  func testEnglish() throws { try everyPlace("en") }
  func testHindi() throws { try everyPlace("hi") }
  func testMarathi() throws { try everyPlace("mr") }

  private func everyPlace(_ language: String) throws {
    for f in try fixtures where f.name.hasPrefix(language) {
      start(f)
      XCUIDevice.shared.press(.home)
      see(f.label)
      pause(2)
      save("\(f.name)-1-compact")
      expand()
      see(f.detail)
      save("\(f.name)-2-expanded")
      XCUIDevice.shared.press(.home)
      lock()
      see(f.detail)
      save("\(f.name)-3-lock")
      unlock()
    }
  }

  /// The real path: sample month, setup page, "Show me how it looks", then the button on the island.
  func testFromTheApp() throws {
    openSampleMonth()
    save("app-1-home")
    XCUIDevice.shared.system.open(URL(string: "spendiq://setup?step=6")!)
    see("Four things I need", in: app)
    save("app-2-setup")
    app.swipeUp()
    save("app-3-setup-end")
    tap(app, "Show me how it looks")
    XCUIDevice.shared.press(.home)
    see("Food budget, ₹140 for today")
    save("app-4-compact")
    expand()
    save("app-5-expanded")
    tap(springboard, "I’m buying")
    // The card asks its question only when it can hear. Without a server it plays a sample voice.
    see("Type instead", in: app)
    save("app-6-buying")
    // More than once, because the card must open every time however slowly the app starts.
    for _ in 1...4 {
      app.terminate()
      pause(2)
      island.tap()
      see("Not today", in: app)
      save("app-7-tapped-from-closed")
      tap(app, "Not today")
      pause(1)
      XCTAssertFalse(app.buttons["Not today"].exists)
    }
    save("app-8-after-the-card")
  }

  /// The longest text on the setup page, in each language.
  func testSetupPage() throws {
    openSampleMonth()
    for (name, file) in [("हिन्दी", "hi"), ("मराठी", "mr"), ("English", "en")] {
      XCUIDevice.shared.system.open(URL(string: "spendiq://setup?step=1")!)
      let choice = app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", name)).firstMatch
      XCTAssert(choice.waitForExistence(timeout: 45))
      choice.tap()
      pause(2)
      app.terminate()
      XCUIDevice.shared.system.open(URL(string: "spendiq://setup?step=6")!)
      see("Shortcuts", in: app)
      save("setup-\(file)-1")
      app.swipeUp()
      save("setup-\(file)-2")
      app.terminate()
    }
  }

  /// iOS suspends the app long before the time is up, so this is what the widget does alone. iOS chooses when to redraw
  /// an activity that has passed its time, so the first minute only takes a picture.
  func testPastItsTime() throws {
    let f = try fixtures[0]
    start(f, lifetime: 45)
    XCUIDevice.shared.press(.home)
    see(f.label)
    for seconds in stride(from: 60, through: 240, by: 60) {
      pause(58)
      let left = first(springboard, [f.label, f.detail])
      save("late-\(seconds)-\(left == nil ? "gone" : "still-there")")
      if seconds > 60 { XCTAssertNil(left) }
    }
  }

  /// A second copy of the app starts its own activity, so iOS uses the minimal layout.
  func testTwoAtOnce() throws {
    start(try fixtures[0])
    start(try fixtures[3], in: XCUIApplication(bundleIdentifier: "com.spendiq.second"))
    XCUIDevice.shared.press(.home)
    pause(3)
    save("two-1-minimal")
  }

  /// Makes the real automation the way the setup page explains it, with Files standing in for a shop, then runs it
  /// while SpendIQ is closed. The names are the ones iOS 27 shows.
  func testShortcuts() throws {
    openSampleMonth()
    pause(3)
    app.terminate()

    // Shortcuts can take minutes to list the actions of an app that was just installed, and only looks when it opens.
    for _ in 1...8 {
      step = 0
      shortcuts.launch()
      first(shortcuts, ["Continue"])?.tap()
      choose("New Shortcut")
      // A phone with Apple Intelligence first offers to write the shortcut for you.
      first(shortcuts, ["Editor"])?.tap()
      for name in ["Automation", "App", "App", "Files"] { choose(name) }
      if findsAction() { break }
    }
    for name in ["Show my budget", "Budget", "Food budget"] { choose(name) }
    save("shortcuts-made")
    choose("Back")

    // The card itself opens the shortcut. The small button on it runs it, and the newest card comes first.
    choose("Play")
    save("shortcuts-after-play")
    describe(springboard, "shortcuts-after-play")
    see("Food budget, ₹140 for today")
    save("shortcuts-played")

    openSampleMonth()
    app.terminate()
    // The simulator took over a minute to start watching for the app.
    pause(100)
    XCUIDevice.shared.press(.home)
    pause(2)
    let icon = springboard.icons["Files"].firstMatch
    if icon.isHittable { icon.tap() } else { shop.activate() }
    // Not checked, because the simulator may never report that an app was opened. Look at the picture.
    let shown = springboard.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", "₹140")).firstMatch.waitForExistence(timeout: 30)
    save("shortcuts-shop-opened-\(shown ? "shown" : "not-shown")")
  }

  private func findsAction() -> Bool {
    let field = shortcuts.searchFields.firstMatch
    field.tap()
    pause(2)
    if let tip = first(shortcuts, ["Continue"]) {
      tip.tap()
      field.tap()
    }
    field.typeText("Show my budget")
    return first(shortcuts, ["Show my budget"]) != nil
  }

  private func choose(_ name: String) {
    see(name, in: shortcuts)
    guard let found = first(shortcuts, [name]) else { return XCTFail("Not in Shortcuts: \(name)") }
    for _ in 1...5 where !found.isHittable && found.frame.midY > shortcuts.frame.maxY - 150 { shortcuts.swipeUp() }
    step += 1
    save("shortcuts-\(step)-\(name)")
    // Shortcuts says the buttons inside an action can't be tapped, though they can.
    if found.isHittable { found.tap() } else { found.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() }
    pause(1)
  }

  // MARK: Steps

  private func start(_ f: Fixture, lifetime: Int = 600, in app: XCUIApplication? = nil) {
    let app = app ?? self.app
    app.launchEnvironment = ["SPENDIQ_CONFIG": f.config, "SPENDIQ_CATEGORY": f.category, "SPENDIQ_LIFETIME": "\(lifetime)"]
    app.launch()
    // Once React has drawn something, the activity has been asked for too.
    _ = app.staticTexts.firstMatch.waitForExistence(timeout: 30)
    pause(2)
  }

  private var island: XCUICoordinate {
    springboard.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: springboard.frame.width / 2 - 75, dy: 32))
  }

  private func expand() {
    island.press(forDuration: 1.2)
    pause(1)
  }

  private func lock() {
    // XCTest has no public way to lock the simulator. This is what the side button does.
    let button = NSSelectorFromString("pressLockButton")
    XCUIDevice.shared.perform(button)
    pause(2)
    XCUIDevice.shared.perform(button)
    pause(2)
    // iOS asks this under the first activities it shows here.
    let allow = springboard.buttons.matching(NSPredicate(format: "label IN {'Allow', 'Always Allow'}")).firstMatch
    if allow.exists { allow.tap() }
  }

  private func unlock() {
    XCUIDevice.shared.press(.home)
    pause(1)
    XCUIDevice.shared.press(.home)
    pause(1)
  }

  private func openSampleMonth() {
    app.launchEnvironment = ["SPENDIQ_CATEGORY": "none", "SPENDIQ_LIFETIME": "600"]
    app.launch()
    // The welcome comes only once. After it, the app opens on Home, where the microphone always is.
    if let sample = first(app, ["Look around with a sample month", "Ask by voice"]), sample.label != "Ask by voice" {
      sample.tap()
      first(app, ["Go to the sample month"])?.tap()
    }
    see("Ask by voice", in: app)
  }

  private func first(_ app: XCUIApplication, _ labels: [String]) -> XCUIElement? {
    let found = app.descendants(matching: .any).matching(NSPredicate(format: "label IN %@", labels))
    guard found.firstMatch.waitForExistence(timeout: 6) else { return nil }
    return found.allElementsBoundByIndex.first { $0.isHittable } ?? found.firstMatch
  }

  /// A phone that has just started can take half a minute to draw its first Live Activity.
  private func see(_ text: String, in app: XCUIApplication? = nil) {
    let app = app ?? springboard
    if app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", text)).firstMatch.waitForExistence(timeout: 45) { return }
    save("missing-\(text)")
    describe(app, "missing-\(text)")
    XCTFail("Not on screen: \(text)")
  }

  private func tap(_ app: XCUIApplication, _ label: String) {
    see(label, in: app)
    first(app, [label])?.tap()
  }

  private func pause(_ seconds: Double) { Thread.sleep(forTimeInterval: seconds) }

  private func save(_ name: String) {
    // Long enough for the island to finish moving.
    pause(2)
    XCTAssertNoThrow(try XCUIScreen.main.screenshot().pngRepresentation.write(to: file(name, "png")))
  }

  private func describe(_ app: XCUIApplication, _ name: String) {
    try? app.debugDescription.write(to: file(name, "txt"), atomically: true, encoding: .utf8)
  }

  private func file(_ name: String, _ type: String) -> URL {
    folder.appendingPathComponent(name.replacingOccurrences(of: "[^A-Za-z0-9]+", with: "-", options: .regularExpression) + "." + type)
  }
}
