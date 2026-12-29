import AppIntents
internal import SpendGuard

// These live in the app target, because Shortcuts only lists the intents it finds there.

@available(iOS 17.0, *)
struct ShowBudgetIntent: LiveActivityIntent {
  static let title: LocalizedStringResource = "Show my budget"
  static let description = IntentDescription("Shows what you have spent this month at the top of the screen, without opening SpendIQ.")
  static var parameterSummary: some ParameterSummary { Summary("Show my \(\.$budget)") }

  @Parameter(title: "Budget") var budget: BudgetChoice

  func perform() async throws -> some IntentResult {
    try await LiveBudget.show(budget.id)
    return .result()
  }
}

@available(iOS 17.0, *)
struct HideBudgetIntent: LiveActivityIntent {
  static let title: LocalizedStringResource = "Hide my budget"
  static let description = IntentDescription("Clears the budget from the top of the screen.")

  func perform() async throws -> some IntentResult {
    await LiveBudget.hide()
    return .result()
  }
}

struct BudgetChoice: AppEntity {
  static let typeDisplayRepresentation: TypeDisplayRepresentation = "Budget"
  static let defaultQuery = BudgetQuery()

  let id: String
  let name: String
  var displayRepresentation: DisplayRepresentation { DisplayRepresentation(title: "\(name)") }
}

struct BudgetQuery: EntityQuery {
  func entities(for ids: [String]) async throws -> [BudgetChoice] {
    try await suggestedEntities().filter { ids.contains($0.id) }
  }

  func suggestedEntities() async throws -> [BudgetChoice] {
    await LiveBudget.budgets.map { BudgetChoice(id: $0.id, name: $0.name) }
  }
}
