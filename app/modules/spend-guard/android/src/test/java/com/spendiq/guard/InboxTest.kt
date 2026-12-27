package com.spendiq.guard

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class InboxTest {
  @Test fun namesAreBusinessesAndNumbersArePeople() {
    listOf("VM-HDFCBK-S", "AXISBK", "jd-sbiupi").forEach { assertTrue(it, isBusinessSender(it)) }
    listOf("+919900000000", "9900000000", "+91 99000 00000", "57575", "", null).forEach { assertFalse("$it", isBusinessSender(it)) }
  }
}
