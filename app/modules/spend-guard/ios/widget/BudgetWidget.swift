import ActivityKit
import SwiftUI
import WidgetKit

@main
struct SpendIQWidgets: WidgetBundle {
  var body: some Widget { BudgetLiveActivity() }
}

struct BudgetLiveActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: BudgetAttributes.self) { context in
      Group {
        if context.isStale { Expired().padding(16) }
        else { LockScreenBudget(state: context.state) }
      }
        .widgetURL(context.state.card())
        .activityBackgroundTint(.black)
        .activitySystemActionForegroundColor(.white)
    } dynamicIsland: { context in
      let state = context.state
      let pill = state.pill
      return DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          if context.isStale { Expired() }
          else { CategoryIcon(pill: pill).font(.system(size: 22, weight: .semibold)).frame(maxHeight: .infinity) }
        }
        DynamicIslandExpandedRegion(.trailing) {
          if !context.isStale { AmountSpent(pill: pill).frame(maxHeight: .infinity) }
        }
        DynamicIslandExpandedRegion(.bottom) {
          if !context.isStale {
            VStack(spacing: 12) {
              // Both step down together, so a long pair never ends up in two sizes.
              ViewThatFits(in: .horizontal) {
                NameAndDetail(pill: pill, size: 15)
                NameAndDetail(pill: pill, size: 14)
                NameAndDetail(pill: pill, size: 13)
              }
              ShareUsed(pill: pill)
              BuyingButton(state: state)
            }
          }
        }
      } compactLeading: {
        // Symbols stand taller than digits of the same size, so this is what makes the two look equal.
        if context.isStale { Expired() }
        else { CategoryIcon(pill: pill).font(.system(size: 13, weight: .semibold)) }
      } compactTrailing: {
        // Past its time, the island shrinks to the icon until the app can end it.
        if !context.isStale { ShortAmount(pill: pill) }
      } minimal: {
        if context.isStale { Expired() }
        else { RingUsed(pill: pill, size: 23, symbol: true) }
      }
      .widgetURL(state.card())
      .keylineTint(context.isStale ? .white : pill.tint)
    }
  }
}

private struct Expired: View {
  var body: some View {
    Image(systemName: "clock").foregroundStyle(.white).accessibilityLabel("SpendIQ")
  }
}

private struct LockScreenBudget: View {
  let state: BudgetAttributes.ContentState
  var body: some View {
    let pill = state.pill
    VStack(spacing: 12) {
      HStack(spacing: 8) {
        CategoryIcon(pill: pill).font(.system(size: 17, weight: .semibold))
        BudgetName(pill: pill)
        Spacer(minLength: 8)
        AmountSpent(pill: pill)
      }
      ShareUsed(pill: pill)
      HStack(spacing: 12) {
        Detail(pill: pill)
        Spacer(minLength: 0)
        BuyingButton(state: state).fixedSize()
      }
    }
    .padding(16)
    // The tint alone lets the wallpaper through.
    .background(.black)
  }
}

private struct CategoryIcon: View {
  let pill: Pill
  var body: some View {
    Image(systemName: pill.symbol).foregroundStyle(pill.tint).accessibilityHidden(true)
  }
}

/// iOS 27 narrows the island beside another activity and in landscape. A ring says more there than "₹…".
private struct ShortAmount: View {
  let pill: Pill
  var body: some View {
    ViewThatFits(in: .horizontal) {
      amount(15)
      amount(13)
      RingUsed(pill: pill, size: 17, symbol: false)
    }
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(pill.label)
  }

  private func amount(_ size: CGFloat) -> some View {
    Text(pill.short)
      .font(.system(size: size, weight: .semibold))
      .monospacedDigit()
      .foregroundStyle(pill.tint)
      .lineLimit(1)
  }
}

private struct AmountSpent: View {
  let pill: Pill
  var body: some View {
    // The budget's name is always beside it.
    Text(pill.spent)
      .font(.system(size: 20, weight: .semibold))
      .monospacedDigit()
      .foregroundStyle(pill.tint)
      .lineLimit(1)
      .minimumScaleFactor(0.6)
      .accessibilityLabel(pill.label)
  }
}

private struct NameAndDetail: View {
  let pill: Pill
  let size: CGFloat
  var body: some View {
    HStack(spacing: 0) {
      BudgetName(pill: pill, size: size)
      Spacer(minLength: 8)
      Detail(pill: pill, size: size).fixedSize()
    }
  }
}

private struct BudgetName: View {
  let pill: Pill
  var size: CGFloat = 15
  var body: some View {
    // The amount beside it is read out with the budget's name.
    Text(pill.budget).font(.system(size: size, weight: .medium)).foregroundStyle(.white).lineLimit(1).accessibilityHidden(true)
  }
}

private struct Detail: View {
  let pill: Pill
  var size: CGFloat = 15
  var body: some View {
    Text(pill.detail)
      .font(.system(size: size, weight: .medium))
      .monospacedDigit()
      .foregroundStyle(.white.opacity(0.65))
      .lineLimit(1)
      .minimumScaleFactor(0.8)
  }
}

private struct ShareUsed: View {
  let pill: Pill
  var body: some View {
    GeometryReader { space in
      Capsule().fill(.white.opacity(0.2)).overlay(alignment: .leading) {
        Capsule().fill(pill.tint).frame(width: space.size.width * pill.share)
      }
    }
    .frame(height: 5)
    .accessibilityHidden(true)
  }
}

private struct RingUsed: View {
  let pill: Pill
  let size: CGFloat
  let symbol: Bool
  var body: some View {
    ZStack {
      Circle().stroke(.white.opacity(0.25), lineWidth: 2.5)
      Circle().trim(from: 0, to: pill.share)
        .stroke(pill.tint, style: StrokeStyle(lineWidth: 2.5, lineCap: .round))
        .rotationEffect(.degrees(-90))
      if symbol { Image(systemName: pill.symbol).font(.system(size: 10, weight: .bold)).foregroundStyle(pill.tint) }
    }
    .frame(width: size, height: size)
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(pill.label)
  }
}

private struct BuyingButton: View {
  let state: BudgetAttributes.ContentState
  var body: some View {
    Link(destination: state.card(buying: true)) {
      Text(state.pill.action)
        .font(.system(size: 15, weight: .semibold))
        .foregroundStyle(.white)
        .lineLimit(1)
        .padding(.horizontal, 20)
        .frame(maxWidth: .infinity, minHeight: 44)
        .background(.white.opacity(0.18), in: Capsule())
    }
  }
}

private extension Pill {
  var share: Double { min(max(fraction, 0), 1) }
  /// Green while there is room, amber when little is left, red once over.
  var tint: Color {
    switch tone {
    case "over": Color(red: 0xFF / 255, green: 0x7A / 255, blue: 0x6B / 255)
    case "low": Color(red: 0xF0 / 255, green: 0xB4 / 255, blue: 0x5C / 255)
    default: Color(red: 0x5F / 255, green: 0xD9 / 255, blue: 0x9C / 255)
    }
  }

  /// Apple's own symbols, so the icon takes the weight and height of the amount beside it.
  var symbol: String {
    switch icon {
    case "food": "fork.knife"
    case "shopping": "bag.fill"
    case "groceries": "basket.fill"
    case "travel": "tram.fill"
    case "bills": "doc.text.fill"
    default: "creditcard.fill"
    }
  }
}

private extension BudgetAttributes.ContentState {
  /// The talk card. `buying` skips its first question.
  func card(buying: Bool = false) -> URL {
    var url = URLComponents()
    url.scheme = "spendiq"
    url.host = "moment"
    url.queryItems = [URLQueryItem(name: "categoryId", value: categoryId)] + (buying ? [URLQueryItem(name: "buying", value: "1")] : [])
    return url.url!
  }
}
