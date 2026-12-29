package com.spendiq.guard

import android.content.SharedPreferences

private const val VISITS = "visits"
private const val KEPT_MS = 14 * 86_400_000L
/** Back within this is the same visit. */
private const val SAME_MS = 15 * 60_000L
private const val NUDGES = "nudgesShown"
/** Long enough to look back over a year of months. */
private const val NUDGES_KEPT_MS = 400 * 86_400_000L
/** A banner as the shop opens and one before paying are about the same order. */
private const val SAME_NUDGE_MS = 60 * 60_000L

private fun timeOf(line: String) = line.substringBefore(' ').toLongOrNull() ?: 0L

/** One line for each time they opened an app they chose: when, then which. */
internal fun withVisit(
  kept: List<String>, pkg: String, now: Long, keptFor: Long = KEPT_MS, sameFor: Long = SAME_MS
): List<String> {
  val recent = kept.filter { timeOf(it) in now - keptFor..now }
  val last = recent.lastOrNull { it.substringAfter(' ') == pkg }
  return if (last != null && now - timeOf(last) < sameFor) recent else recent + "$now $pkg"
}

internal fun withNudge(kept: List<String>, pkg: String, now: Long) = withVisit(kept, pkg, now, NUDGES_KEPT_MS, SAME_NUDGE_MS)

private fun SharedPreferences.linesOf(key: String) = getString(key, null).orEmpty().lines().filter(String::isNotEmpty)
private fun List<String>.asVisits() = map { mapOf("pkg" to it.substringAfter(' '), "at" to timeOf(it)) }

internal fun SharedPreferences.addVisit(pkg: String, now: Long = System.currentTimeMillis()) =
  edit().putString(VISITS, withVisit(linesOf(VISITS), pkg, now).joinToString("\n")).apply()

internal fun SharedPreferences.visits() = linesOf(VISITS).asVisits()

/** Call it only once a banner is on the screen. */
internal fun SharedPreferences.addNudge(pkg: String, now: Long = System.currentTimeMillis()) =
  edit().putString(NUDGES, withNudge(linesOf(NUDGES), pkg, now).joinToString("\n")).apply()

internal fun SharedPreferences.nudges() = linesOf(NUDGES).asVisits()
