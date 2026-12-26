import BackgroundTasks
import ExpoModulesCore

public final class SpendGuardAppDelegate: ExpoAppDelegateSubscriber {
  public func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    BGTaskScheduler.shared.register(forTaskWithIdentifier: LiveBudget.cleanUp, using: .main) { task in
      Task { @MainActor in
        await LiveBudget.endExpired()
        task.setTaskCompleted(success: true)
      }
    }
    Task { await LiveBudget.endExpired() }
    #if targetEnvironment(simulator)
    showFixture()
    #endif
    return true
  }

  #if targetEnvironment(simulator)
  /// Lets the screenshot tests show any amount in any language. Left out of builds for a real phone.
  private func showFixture() {
    let env = ProcessInfo.processInfo.environment
    guard let json = env["SPENDIQ_CONFIG"], let category = env["SPENDIQ_CATEGORY"] else { return }
    NotificationCenter.default.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { _ in
      Task { @MainActor in
        do {
          try await LiveBudget.save(json)
          try await LiveBudget.show(category)
        } catch {
          NSLog("SpendIQ fixture failed: \(error)")
        }
      }
    }
  }
  #endif
}
