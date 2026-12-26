import ActivityKit
import ExpoModulesCore
import os

public final class SpendGuardModule: Module {
  public func definition() -> ModuleDefinition {
    Name("SpendGuard")

    AsyncFunction("configure") { (json: String) in
      try await LiveBudget.save(json)
    }

    AsyncFunction("liveAllowed") { () async -> Bool in
      for i in 0..<20 {
        let on = ActivityAuthorizationInfo().areActivitiesEnabled
        Logger().notice("SpendIQ check: live \(on, privacy: .public) try \(i, privacy: .public)")
        if on { return true }
        try? await Task.sleep(for: .milliseconds(100))
      }
      return false
    }

    AsyncFunction("preview") { (categoryId: String) in
      try await LiveBudget.show(categoryId)
    }
  }
}
