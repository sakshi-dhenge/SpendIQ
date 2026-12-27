package com.spendiq.guard

internal class ForegroundTracker {
  enum class Change { ENTER, LEAVE, NONE }

  private var visit: String? = null
  private var payingUntil = 0L

  fun resumed(pkg: String, watched: Boolean, moment: Boolean = false, payment: Boolean = false, at: Long = 0): Change {
    if (moment) return Change.NONE
    if (payment && visit != null) {
      if (payingUntil != 0L) return Change.NONE
      payingUntil = at + 180_000
      return Change.LEAVE
    }
    if (payingUntil != 0L && at > payingUntil) clear()
    payingUntil = 0L
    if (!watched) return clear()
    if (pkg == visit) return Change.NONE
    visit = pkg
    return Change.ENTER
  }

  fun clear(): Change {
    if (visit == null) return Change.NONE
    payingUntil = 0L
    visit = null
    return Change.LEAVE
  }
}
