import XCTest

/// Photographs the budget in the Dynamic Island and on the Lock Screen. See README.md.
final class Screens: XCTestCase {
  private struct Fixture: Decodable { let name, category, config, label, detail: String }

  private let app = XCUIApplication(bundleIdentifier: "com.spendiq.app")
  private let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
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
    see("Food budget, ₹840 left")
    save("app-4-compact")
    expand()
    save("app-5-expanded")
    tap(springboard, "I’m buying")
    see("What are you buying, and for how much?", in: app)
    save("app-6-buying")
    app.terminate()
    pause(2)
    island.tap()
    see("Just looking", in: app)
    save("app-7-tapped-from-closed")
    tap(app, "Just looking")
    save("app-8-after-the-card")
  }

  /// iOS suspends the app long before the time is up, so this is what the widget does alone.
  func testPastItsTime() throws {
    let f = try fixtures[0]
    start(f, lifetime: 75)
    XCUIDevice.shared.press(.home)
    see(f.label)
    pause(90)
    save("late-1-compact")
    describe(springboard, "late-1-compact")
  }

  /// A second copy of the app starts its own activity, so iOS uses the minimal layout.
  func testTwoAtOnce() throws {
    start(try fixtures[0])
    start(try fixtures[3], in: XCUIApplication(bundleIdentifier: "com.spendiq.second"))
    XCUIDevice.shared.press(.home)
    pause(3)
    save("two-1-minimal")
  }

  /// What the owner sets up by hand: "When Maps is opened, run immediately, Show my budget". SpendIQ is closed throughout.
  func testShortcutsAutomation() throws {
    openSampleMonth()
    app.terminate()
    let shortcuts = XCUIApplication(bundleIdentifier: "com.apple.shortcuts")
    shortcuts.launch()
    let steps: [[String]] = [
      ["Automation"], ["New Automation", "Create Personal Automation", "Create Automation"], ["App"], ["Choose"], ["Maps"], ["Done"],
      ["Run Immediately"], ["Next"], ["New Blank Automation", "Create New Shortcut"], ["Search Actions", "Add Action"],
    ]
    for (i, names) in steps.enumerated() {
      let found = first(shortcuts, names)
      save("auto-\(i)")
      describe(shortcuts, "auto-\(i)")
      guard let found else { return XCTFail("Not in Shortcuts: \(names)") }
      found.tap()
    }
  }

  // MARK: Steps

  private func start(_ f: Fixture, lifetime: Int = 600, in app: XCUIApplication? = nil) {
    let app = app ?? self.app
    app.launchEnvironment = ["SPENDIQ_CONFIG": f.config, "SPENDIQ_CATEGORY": f.category, "SPENDIQ_LIFETIME": "\(lifetime)"]
    app.launch()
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
    // iOS asks once, under the first activity it shows here.
    let allow = springboard.buttons["Allow"]
    if allow.exists { allow.tap() }
  }

  private func unlock() {
    XCUIDevice.shared.press(.home)
    pause(1)
    XCUIDevice.shared.press(.home)
    pause(1)
  }

  private func openSampleMonth() {
    app.launchEnvironment = [:]
    app.launch()
    if let sample = first(app, ["Look around with a sample month", "Left for December"]), sample.label != "Left for December" { sample.tap() }
    see("Left for December", in: app)
  }

  private func first(_ app: XCUIApplication, _ labels: [String]) -> XCUIElement? {
    let found = app.descendants(matching: .any).matching(NSPredicate(format: "label IN %@", labels))
    guard found.firstMatch.waitForExistence(timeout: 10) else { return nil }
    return found.allElementsBoundByIndex.first { $0.isHittable } ?? found.firstMatch
  }

  private func see(_ text: String, in app: XCUIApplication? = nil) {
    let app = app ?? springboard
    if app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", text)).firstMatch.waitForExistence(timeout: 15) { return }
    save("missing")
    describe(app, "missing")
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
    XCTAssertNoThrow(try XCUIScreen.main.screenshot().pngRepresentation.write(to: folder.appendingPathComponent("\(name).png")))
  }

  private func describe(_ app: XCUIApplication, _ name: String) {
    try? app.debugDescription.write(to: folder.appendingPathComponent("\(name).txt"), atomically: true, encoding: .utf8)
  }
}
