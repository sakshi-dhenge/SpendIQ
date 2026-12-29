package com.spendiq.guard

import org.junit.Assert.assertEquals
import org.junit.Test

class VisitsTest {
  private val now = 1_800_000_000_000L
  private fun minutes(n: Long) = now + n * 60_000

  @Test fun goingBackSoonIsTheSameVisit() {
    val once = withVisit(emptyList(), "shop", now)
    assertEquals(once, withVisit(once, "shop", minutes(14)))
    assertEquals(2, withVisit(once, "shop", minutes(15)).size)
    assertEquals(2, withVisit(once, "other", minutes(1)).size)
  }

  @Test fun anOldVisitIsForgotten() {
    val old = withVisit(emptyList(), "shop", now)
    assertEquals(listOf("${minutes(15 * 24 * 60)} shop"), withVisit(old, "shop", minutes(15 * 24 * 60)))
  }
}
