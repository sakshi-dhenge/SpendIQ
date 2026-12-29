package com.spendiq.guard

import android.content.Context
import android.content.SharedPreferences
import android.util.Log
import java.util.Calendar
import kotlin.math.roundToInt
import org.json.JSONException
import org.json.JSONObject

internal const val MOMENT_ACTIVITY = "com.spendiq.guard.MomentActivity"
internal const val CONFIG = "config"
/** Switched off in the app. Nothing but the same switch undoes it. */
internal const val OFF = "off"
/** The day "Pause for today" was tapped on the notification. It undoes itself, because a tap there is easy to forget. */
internal const val PAUSED_ON = "pausedOn"

internal fun Context.guardPrefs() = getSharedPreferences("spend_guard", Context.MODE_PRIVATE)

internal fun dayNumber(now: Calendar = Calendar.getInstance()) = now.get(Calendar.YEAR) * 1000 + now.get(Calendar.DAY_OF_YEAR)
internal fun SharedPreferences.isOff() = getBoolean(OFF, false)
internal fun SharedPreferences.isPaused() = getInt(PAUSED_ON, 0) == dayNumber()

internal fun Context.readConfig() = try {
  guardPrefs().getString(CONFIG, null)?.let(::GuardConfig)
} catch (_: JSONException) {
  Log.w("SpendGuard", "Saved config is unreadable")
  null
}

internal data class WidgetState(val day: JSONObject?, val notes: List<JSONObject>)

internal data class Pill(
  val text: String,
  val label: String,
  val short: String,
  val amount: String,
  val title: String,
  val detail: String,
  val action: String,
  val notNow: String,
  val fraction: Float,
  val icon: String,
  val warning: Boolean
)

internal class GuardConfig(json: String) {
  private val config = JSONObject(json)
  val collapseAfter = config.getLong("collapseAfter").coerceAtLeast(0)
  val watched = config.getJSONArray("watched").let { apps ->
    (0 until apps.length()).associate { index ->
      val app = apps.getJSONObject(index)
      app.getString("pkg") to app.getString("categoryId")
    }
  }
  val payments = config.optJSONArray("payments")?.let { list ->
    (0 until list.length()).map { list.getString(it) }.toSet()
  }.orEmpty()
  val start = config.optString("start", "Tap to start")
  val ask = config.optString("ask", "Ask SpendIQ")
  private val from = config.getLong("from")
  private val days = config.getJSONArray("days").let { list ->
    (0 until list.length()).map { pillsOf(list.getJSONObject(it)) }
  }

  private fun index(now: Calendar): Int {
    val midnight = (now.clone() as Calendar).apply {
      set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0)
    }
    return ((midnight.timeInMillis - from) / 86_400_000.0).roundToInt()
  }

  val pills: Map<String, Pill> get() = days.getOrNull(index(Calendar.getInstance())).orEmpty()

  fun widget(now: Calendar = Calendar.getInstance()): WidgetState {
    val minute = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE)
    val day = config.optJSONArray("widget")?.optJSONObject(index(now))
    val notes = day?.optJSONArray("notes")?.let { list ->
      (0 until list.length()).map { list.getJSONObject(it) }.filter {
        minute in it.getInt("from") until it.getInt("until")
      }
    }.orEmpty()
    return WidgetState(day, notes)
  }

  fun livePill(category: String): Pill? {
    val pill = pills[category] ?: return null
    val note = widget().notes.firstOrNull { it.getString("categoryId") == category } ?: return pill
    return pill.copy(title = note.getString("quote"), detail = pill.title, short = pill.amount)
  }

  private fun pillsOf(budgets: JSONObject) = budgets.keys().asSequence().associateWith { id ->
    val p = budgets.getJSONObject(id)
    Pill(
      p.getString("text"), p.getString("label"),
      if (p.getString("tone") == "over") config.optString("over", "Over") else p.getString("short"),
      p.getString("short"), p.getString("title"), p.getString("detail"), p.getString("action"), config.optString("notNow", "Not now"),
      p.getDouble("fraction").coerceIn(0.0, 1.0).toFloat(),
      p.getString("icon"), p.getString("tone") != "ok"
    )
  }
}
