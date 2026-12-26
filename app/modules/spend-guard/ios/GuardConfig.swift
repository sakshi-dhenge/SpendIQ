import Foundation

/// The part of the config from JavaScript that iOS needs.
struct GuardConfig: Decodable {
  private static let store = UserDefaults(suiteName: "group.com.spendiq.app") ?? .standard
  private static let key = "config"

  private let from: Double
  private let days: [[String: Pill]]

  static var saved: GuardConfig? {
    store.string(forKey: key).flatMap { try? JSONDecoder().decode(GuardConfig.self, from: Data($0.utf8)) }
  }

  static func save(_ json: String) throws {
    _ = try JSONDecoder().decode(GuardConfig.self, from: Data(json.utf8))
    store.set(json, forKey: key)
  }

  /// JavaScript sends the coming days ahead because it is asleep when the date changes.
  var today: [String: Pill] {
    let midnight = Calendar.current.startOfDay(for: .now).timeIntervalSince1970 * 1000
    let index = Int(((midnight - from) / 86_400_000).rounded())
    return days.isEmpty ? [:] : days[min(max(index, 0), days.count - 1)]
  }
}
