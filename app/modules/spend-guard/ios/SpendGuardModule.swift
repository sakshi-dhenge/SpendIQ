import ActivityKit
import ExpoModulesCore

public final class SpendGuardModule: Module {
  public func definition() -> ModuleDefinition {
    Name("SpendGuard")

    AsyncFunction("configure") { (json: String) in
      try await LiveBudget.save(json)
    }

    AsyncFunction("liveAllowed") { () -> Bool in
      ActivityAuthorizationInfo().areActivitiesEnabled
    }

    AsyncFunction("preview") { (categoryId: String) in
      try await LiveBudget.show(categoryId)
    }
  }
}
