package com.spendiq.guard

internal class ForegroundTracker {
  enum class Change { ENTER, LEAVE, NONE }

  private var visit: String? = null

  fun resumed(pkg: String, watched: Boolean, moment: Boolean = false): Change {
    if (moment) return Change.NONE
    if (!watched) return clear()
    if (pkg == visit) return Change.NONE
    visit = pkg
    return Change.ENTER
  }

  fun clear(): Change {
    if (visit == null) return Change.NONE
    visit = null
    return Change.LEAVE
  }
}
