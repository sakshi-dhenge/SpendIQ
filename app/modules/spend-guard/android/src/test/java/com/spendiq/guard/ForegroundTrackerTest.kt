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

  @Test fun payingHidesTheAlertButReturningWithinThreeMinutesDoesNotRepeatIt() {
    tracker.resumed("food", true)
    assertEquals(PAY, tracker.resumed("pay", false, payment = true, at = 1000))
    assertEquals("food", tracker.visiting())
    assertEquals(NONE, tracker.resumed("pay", false, payment = true, at = 90000))
    assertEquals(NONE, tracker.resumed("food", true, at = 180999))
    tracker.resumed("pay", false, payment = true, at = 200000)
    assertEquals(ENTER, tracker.resumed("food", true, at = 380001))
    tracker.resumed("pay", false, payment = true, at = 400000)
    assertEquals(ENTER, tracker.resumed("shop", true, at = 400500))
  }
}
