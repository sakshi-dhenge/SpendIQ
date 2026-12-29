import ActivityKit

/// What pillFor() wrote for one category, already in the person's language.
struct Pill: Codable, Hashable {
  let text: String
  let label: String
  let budget: String
  let spent: String
  let short: String
  let detail: String
  let action: String
  let fraction: Double
  let tone: String
  let icon: String
}

/// Compiled into both the app and the widget. iOS pairs the two by this type's name and fields.
struct BudgetAttributes: ActivityAttributes {
  struct ContentState: Codable, Hashable {
    let categoryId: String
    let pill: Pill
  }
}
