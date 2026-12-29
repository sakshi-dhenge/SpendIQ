package com.spendiq.guard

import java.util.Calendar
import java.util.GregorianCalendar
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Test

class PauseTest {
  @Test fun aPauseLastsTillMidnightAlsoOverNewYear() {
    val tapped = dayNumber(GregorianCalendar(2026, Calendar.DECEMBER, 31, 0, 33))
    assertEquals(tapped, dayNumber(GregorianCalendar(2026, Calendar.DECEMBER, 31, 23, 59)))
    assertNotEquals(tapped, dayNumber(GregorianCalendar(2027, Calendar.JANUARY, 1, 0, 0)))
    assertNotEquals(tapped, dayNumber(GregorianCalendar(2027, Calendar.DECEMBER, 31, 0, 33)))
  }
}
