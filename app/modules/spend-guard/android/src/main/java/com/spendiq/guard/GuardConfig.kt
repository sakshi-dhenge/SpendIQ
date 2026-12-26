package com.spendiq.guard

import android.content.Context
import org.json.JSONObject

internal const val MOMENT_ACTIVITY = "com.spendiq.guard.MomentActivity"
internal const val PLACEMENT = "placement"
internal const val CONFIG = "config"

internal fun Context.guardPrefs() = getSharedPreferences("spend_guard", Context.MODE_PRIVATE)

internal data class Pill(
  val text: String,
  val label: String,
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
  val pills = config.getJSONObject("pills").let { budgets ->
    budgets.keys().asSequence().associateWith { id ->
      val p = budgets.getJSONObject(id)
      Pill(
        p.getString("text"), p.getString("label"),
        p.getDouble("fraction").coerceIn(0.0, 1.0).toFloat(),
        p.getString("icon"), p.getString("tone") != "ok"
      )
    }
  }
}
