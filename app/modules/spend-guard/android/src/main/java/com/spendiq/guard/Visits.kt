package com.spendiq.guard

import android.content.SharedPreferences

private const val VISITS = "visits"
private const val KEPT_MS = 14 * 86_400_000L
/** Back within this is the same visit. */
private const val SAME_MS = 15 * 60_000L

private fun timeOf(line: String) = line.substringBefore(' ').toLongOrNull() ?: 0L

/** One line for each time they opened an app they chose: when, then which. */
internal fun withVisit(kept: List<String>, pkg: String, now: Long): List<String> {
  val recent = kept.filter { timeOf(it) in now - KEPT_MS..now }
  val last = recent.lastOrNull { it.substringAfter(' ') == pkg }
  return if (last != null && now - timeOf(last) < SAME_MS) recent else recent + "$now $pkg"
}

private fun SharedPreferences.visitLines() = getString(VISITS, null).orEmpty().lines().filter(String::isNotEmpty)

internal fun SharedPreferences.addVisit(pkg: String, now: Long = System.currentTimeMillis()) =
  edit().putString(VISITS, withVisit(visitLines(), pkg, now).joinToString("\n")).apply()

internal fun SharedPreferences.visits() = visitLines().map { mapOf("pkg" to it.substringAfter(' '), "at" to timeOf(it)) }
