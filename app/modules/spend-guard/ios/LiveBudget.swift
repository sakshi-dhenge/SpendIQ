import ActivityKit
import BackgroundTasks
import Foundation

public struct BudgetNotReady: LocalizedError {
  public let errorDescription: String? = "Open SpendIQ once, so it can work out your budget."
}

/// The budget in the Dynamic Island and on the Lock Screen. Only one shows at a time.
@MainActor
public enum LiveBudget {
  static let cleanUp = "com.spendiq.app.end-budget"

  private typealias Live = Activity<BudgetAttributes>
  private static var ending: Task<Void, Never>?
  /// ActivityKit's own copy can still hold the previous category and time just after an update.
  private static var shown: (category: String, until: Date)?

  /// Today's budgets, for the list in Shortcuts.
  public static var budgets: [(id: String, name: String)] {
    (GuardConfig.saved?.today ?? [:]).map { ($0.key, $0.value.budget) }.sorted { $0.name < $1.name }
  }

  /// iOS allows this only while the app is open or inside a LiveActivityIntent.
  public static func show(_ categoryId: String) async throws {
    guard let pill = GuardConfig.saved?.today[categoryId] else { throw BudgetNotReady() }
    let midnight = Calendar.current.dateInterval(of: .day, for: .now)?.end ?? .distantFuture
    let until = min(Date.now + lifetime, midnight)
    shown = (categoryId, until)
    let content = ActivityContent(state: BudgetAttributes.ContentState(categoryId: categoryId, pill: pill), staleDate: until)
    let live: Live
    if let current = Live.activities.first(where: { $0.activityState == .active }) {
      live = current
      await current.update(content)
    } else {
      live = try Live.request(attributes: BudgetAttributes(), content: content)
    }
    for other in Live.activities where other.id != live.id {
      await other.end(nil, dismissalPolicy: .immediate)
    }
    endLater()
  }

  public static func hide() async {
    ending?.cancel()
    shown = nil
    for live in Live.activities { await live.end(nil, dismissalPolicy: .immediate) }
  }

  /// Saves what to show, and corrects the amount already on screen after a purchase.
  static func save(_ json: String) async throws {
    try GuardConfig.save(json)
    guard let live = Live.activities.first(where: { $0.activityState == .active }) else { return }
    let categoryId = shown?.category ?? live.content.state.categoryId
    guard let pill = GuardConfig.saved?.today[categoryId] else { return await hide() }
    let state = BudgetAttributes.ContentState(categoryId: categoryId, pill: pill)
    guard state != live.content.state else { return }
    await live.update(ActivityContent(state: state, staleDate: shown?.until ?? live.content.staleDate))
  }

  static func endExpired() async {
    for live in Live.activities where (shown?.until ?? live.content.staleDate ?? .distantFuture) <= .now {
      await live.end(nil, dismissalPolicy: .immediate)
    }
  }

  /// Only the app can end an activity, and iOS suspends it seconds after an intent. The task ends it on time if the
  /// app is awake, or as soon as it next is. The background request asks iOS to wake it. Meanwhile the widget sees
  /// that the stale date has passed and drops the amount by itself.
  private static func endLater() {
    ending?.cancel()
    ending = Task {
      try? await Task.sleep(for: .seconds(lifetime))
      if !Task.isCancelled { await endExpired() }
    }
    let request = BGAppRefreshTaskRequest(identifier: cleanUp)
    request.earliestBeginDate = .now + lifetime
    try? BGTaskScheduler.shared.submit(request)
  }

  private static var lifetime: TimeInterval {
    #if targetEnvironment(simulator)
    if let seconds = ProcessInfo.processInfo.environment["SPENDIQ_LIFETIME"].flatMap(Double.init) { return seconds }
    #endif
    return 180
  }
}
