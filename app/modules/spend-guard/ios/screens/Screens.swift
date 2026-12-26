import XCTest

/// Photographs the budget in the Dynamic Island and on the Lock Screen. See README.md.
final class Screens: XCTestCase {
  private struct Fixture: Decodable { let name, category, config: String }

  private let app = XCUIApplication(bundleIdentifier: "com.spendiq.app")
  private let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
  private let folder = URL(fileURLWithPath: ProcessInfo.processInfo.environment["SCREENS_DIR"]!)

  private var fixtures: [Fixture] {
    get throws { try JSONDecoder().decode([Fixture].self, from: Data(contentsOf: folder.appendingPathComponent("fixtures.json"))) }
  }

  override func setUp() { continueAfterFailure = true }

  func testEnglish() throws { try everyPlace("en") }
  func testHindi() throws { try everyPlace("hi") }
  func testMarathi() throws { try everyPlace("mr") }

  private func everyPlace(_ language: String) throws {
    for f in try fixtures where f.name.hasPrefix(language) {
      start(f)
      XCUIDevice.shared.press(.home)
      save("\(f.name)-1-compact")
      expand()
      save("\(f.name)-2-expanded")
      XCUIDevice.shared.press(.home)
      lock()
      save("\(f.name)-3-lock")
      unlock()
    }
  }

  /// The real path: sample month, setup page, "Show me how it looks", then the button on the island.
  func testFromTheApp() throws {
    app.launchEnvironment = [:]
    app.launch()
    tap(app, "Look around with a sample month")
    pause(3)
    save("app-1-home")
    XCUIDevice.shared.system.open(URL(string: "spendiq://setup?step=6")!)
    pause(3)
    save("app-2-setup")
    app.swipeUp()
    pause(1)
    save("app-3-setup-end")
    tap(app, "Show me how it looks")
    XCUIDevice.shared.press(.home)
    save("app-4-compact")
    expand()
    save("app-5-expanded")
    tap(springboard, "I’m buying")
    pause(4)
    XCTAssertEqual(app.state, .runningForeground)
    save("app-6-buying")
    app.terminate()
    island.tap()
    pause(6)
    XCTAssertEqual(app.state, .runningForeground)
    save("app-7-tapped-from-closed")
  }

  /// iOS suspends the app before the time is up, so this is what the widget does alone.
  func testPastItsTime() throws {
    start(try fixtures[0], lifetime: 25)
    XCUIDevice.shared.press(.home)
    pause(40)
    save("late-1-compact")
  }

  /// A second copy of the app starts its own activity, so iOS uses the minimal layout.
  func testTwoAtOnce() throws {
    start(try fixtures[0])
    start(try fixtures[3], in: XCUIApplication(bundleIdentifier: "com.spendiq.second"))
    XCUIDevice.shared.press(.home)
    pause(2)
    save("two-1-minimal")
  }

  func testShortcuts() throws {
    let shortcuts = XCUIApplication(bundleIdentifier: "com.apple.shortcuts")
    shortcuts.launch()
    pause(5)
    save("shortcuts-1")
    describe(shortcuts, "shortcuts-1")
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
  }

  private func unlock() {
    XCUIDevice.shared.press(.home)
    pause(1)
    XCUIDevice.shared.press(.home)
    pause(1)
  }

  private func tap(_ app: XCUIApplication, _ label: String) {
    let element = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", label)).firstMatch
    guard element.waitForExistence(timeout: 20) else {
      describe(app, "missing-\(label)")
      return XCTFail("Not on screen: \(label)")
    }
    element.tap()
    pause(1)
  }

  private func pause(_ seconds: Double) { Thread.sleep(forTimeInterval: seconds) }

  private func save(_ name: String) {
    pause(1)
    XCTAssertNoThrow(try XCUIScreen.main.screenshot().pngRepresentation.write(to: folder.appendingPathComponent("\(name).png")))
  }

  private func describe(_ app: XCUIApplication, _ name: String) {
    try? app.debugDescription.write(to: folder.appendingPathComponent("\(name).txt"), atomically: true, encoding: .utf8)
  }
}
