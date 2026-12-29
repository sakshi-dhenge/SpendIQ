package com.spendiq.guard

internal class ForegroundTracker {
  /** PAY: a payment app opened from a watched one. */
  enum class Change { ENTER, PAY, LEAVE, NONE }

  private var visit: String? = null
  private var payingUntil = 0L

  fun resumed(pkg: String, watched: Boolean, moment: Boolean = false, payment: Boolean = false, at: Long = 0): Change {
    if (moment) return Change.NONE
    if (payment && visit != null) {
      if (payingUntil != 0L) return Change.NONE
      payingUntil = at + 180_000
      return Change.PAY
    }
    if (payingUntil != 0L && at > payingUntil) clear()
    payingUntil = 0L
    if (!watched) return clear()
    if (pkg == visit) return Change.NONE
    visit = pkg
    return Change.ENTER
  }

  /** The watched app they are in, also while they pay. */
  fun visiting() = visit

  fun clear(): Change {
    if (visit == null) return Change.NONE
    payingUntil = 0L
    visit = null
    return Change.LEAVE
  }
}
