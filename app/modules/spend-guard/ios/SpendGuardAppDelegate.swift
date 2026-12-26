import ActivityKit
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
  /// Lets the screenshot tests show any amount in any language, or start with none. Left out of builds for a real phone.
  private func showFixture() {
    guard let category = ProcessInfo.processInfo.environment["SPENDIQ_CATEGORY"] else { return }
    NotificationCenter.default.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { _ in
      Task { @MainActor in
        do {
          if category == "none" { await LiveBudget.hide() } else { try await LiveBudget.show(category) }
          NSLog("SpendIQ fixture: \(category), allowed \(ActivityAuthorizationInfo().areActivitiesEnabled)")
        } catch {
          NSLog("SpendIQ fixture failed: \(category), \(error)")
        }
      }
    }
  }
  #endif
}
