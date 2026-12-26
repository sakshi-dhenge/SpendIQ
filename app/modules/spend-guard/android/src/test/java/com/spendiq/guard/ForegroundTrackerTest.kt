package com.spendiq.guard

import com.spendiq.guard.ForegroundTracker.Change.*
import org.junit.Assert.assertEquals
import org.junit.Test

class ForegroundTrackerTest {
  private val tracker = ForegroundTracker()

  @Test fun onePillPerVisit() {
    assertEquals(ENTER, tracker.resumed("food", true))
    assertEquals(NONE, tracker.resumed("food", true))
    assertEquals(LEAVE, tracker.resumed("home", false))
    assertEquals(NONE, tracker.resumed("other", false))
    assertEquals(ENTER, tracker.resumed("food", true))
  }

  @Test fun momentAndReturnKeepVisitButMainActivityEndsIt() {
    tracker.resumed("food", true)
    assertEquals(NONE, tracker.resumed("self", false, moment = true))
    assertEquals(NONE, tracker.resumed("food", true))
    assertEquals(LEAVE, tracker.resumed("self", false))
  }

  @Test fun switchingAwayFromMomentToAnotherAppEndsVisit() {
    tracker.resumed("food", true)
    tracker.resumed("self", false, moment = true)
    assertEquals(LEAVE, tracker.resumed("browser", false))
    assertEquals(ENTER, tracker.resumed("food", true))
  }

  @Test fun screenOffEndsVisit() {
    tracker.resumed("food", true)
    assertEquals(LEAVE, tracker.clear())
    assertEquals(ENTER, tracker.resumed("food", true))
  }

  @Test fun directSwitchReplacesPillEvenWithSameBudget() {
    tracker.resumed("food", true)
    assertEquals(ENTER, tracker.resumed("otherFood", true))
    assertEquals(NONE, tracker.resumed("otherFood", true))
  }
}
