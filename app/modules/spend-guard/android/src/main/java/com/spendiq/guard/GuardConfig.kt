package com.spendiq.guard

import android.content.Context
import java.util.Calendar
import kotlin.math.roundToInt
import org.json.JSONObject

internal const val MOMENT_ACTIVITY = "com.spendiq.guard.MomentActivity"
internal const val CONFIG = "config"
/** Whether the person left the guard on, so a restart never undoes a Stop. */
internal const val ENABLED = "enabled"

internal fun Context.guardPrefs() = getSharedPreferences("spend_guard", Context.MODE_PRIVATE)

internal data class Pill(
  val text: String,
  val label: String,
  val short: String,
  val title: String,
  val detail: String,
  val action: String,
  val typeAction: String,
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
  private val from = config.getLong("from")
  private val days = config.getJSONArray("days").let { list ->
    (0 until list.length()).map { pillsOf(list.getJSONObject(it)) }
  }

  /** Today's pills. JavaScript sends the coming days ahead because it may be asleep when the date changes. */
  val pills: Map<String, Pill>
    get() {
      val midnight = Calendar.getInstance().apply {
        set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0)
      }.timeInMillis
      val index = ((midnight - from) / 86_400_000.0).roundToInt()
      return days.getOrNull(index).orEmpty()
    }

  private fun pillsOf(budgets: JSONObject) = budgets.keys().asSequence().associateWith { id ->
    val p = budgets.getJSONObject(id)
    Pill(
      p.getString("text"), p.getString("label"),
      if (p.getString("tone") == "over") config.optString("over", "Over") else p.getString("short"),
      p.getString("title"), p.getString("detail"), p.getString("action"), config.optString("typeAction", "Type it"),
      p.getDouble("fraction").coerceIn(0.0, 1.0).toFloat(),
      p.getString("icon"), p.getString("tone") != "ok"
    )
  }
}
