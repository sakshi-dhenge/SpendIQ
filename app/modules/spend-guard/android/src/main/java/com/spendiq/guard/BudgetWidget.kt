package com.spendiq.guard

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.util.SizeF
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import org.json.JSONObject

class BudgetWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = refresh(context, context.readConfig())

  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) {
    if (Build.VERSION.SDK_INT < 31) refresh(context, context.readConfig())
  }

  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      Intent.ACTION_DATE_CHANGED, Intent.ACTION_USER_PRESENT -> if (!GuardService.running) refresh(context, context.readConfig())
      else -> super.onReceive(context, intent)
    }
  }

  companion object {
    private const val WIDE = 240
    private const val SAVED = 0xff0a7548.toInt()
    private const val INK = 0xff111413.toInt()

    internal fun pin(context: Context, mode: String): Boolean {
      if (Build.VERSION.SDK_INT < 26) return false
      val manager = AppWidgetManager.getInstance(context)
      val provider = ComponentName(context, BudgetWidget::class.java)
      if (!manager.isRequestPinAppWidgetSupported || manager.getAppWidgetIds(provider).isNotEmpty()) return false
      if (mode == "pin") return manager.requestPinAppWidget(provider, null, null)
      if (mode == "offer") {
        val prefs = context.guardPrefs()
        if (prefs.getBoolean("widgetOffered", false)) return false
        prefs.edit().putBoolean("widgetOffered", true).apply()
      }
      return true
    }

    internal fun refresh(context: Context, config: GuardConfig?) {
      val manager = AppWidgetManager.getInstance(context)
      val ids = manager.getAppWidgetIds(ComponentName(context, BudgetWidget::class.java))
      if (ids.isEmpty()) return
      val day = config?.widget()
      fun layout(small: Boolean) = card(context, config, day, small)
      if (Build.VERSION.SDK_INT >= 31) {
        manager.updateAppWidget(ids, RemoteViews(mapOf(
          SizeF(110f, 90f) to layout(true), SizeF(WIDE.toFloat(), 90f) to layout(false)
        )))
      } else for (id in ids) {
        val width = manager.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, WIDE)
        manager.updateAppWidget(id, layout(width < WIDE))
      }
    }

    private fun open(context: Context, route: String): PendingIntent {
      val intent = Intent(Intent.ACTION_VIEW, Uri.parse("spendiq://$route"))
        .setClassName(context, "${context.packageName}.MainActivity")
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      return PendingIntent.getActivity(context, 0, intent, PendingIntent.FLAG_IMMUTABLE)
    }

    private fun card(context: Context, config: GuardConfig?, day: JSONObject?, small: Boolean): RemoteViews {
      val kept = day?.optString("kind") == "kept"
      val sub = 0xff5b635f.toInt()
      val ink = when {
        kept -> SAVED
        day?.optString("kind") == "over" -> 0xff8f4d00.toInt()
        else -> INK
      }
      val title = day?.getString(if (kept && !small) "headline" else "amount") ?: "SpendIQ"
      val caption = day?.getString("caption") ?: config?.start ?: "Tap to start"
      return RemoteViews(context.packageName, if (small) R.layout.budget_widget_small else R.layout.budget_widget).apply {
        setOnClickPendingIntent(R.id.widget_card, open(context, "/"))
        setTextViewText(R.id.widget_title, title)
        setTextColor(R.id.widget_title, ink)
        setTextViewText(R.id.widget_caption, caption)
        setTextColor(R.id.widget_caption, if (kept) ink else sub)
        if (!small) {
          setTextViewTextSize(R.id.widget_title, TypedValue.COMPLEX_UNIT_SP, if (kept) 26f else 30f)
          setViewVisibility(R.id.widget_caption, if (kept || day == null) View.GONE else View.VISIBLE)
          setTextViewText(R.id.widget_detail, day?.getString("detail") ?: caption)
          setTextColor(R.id.widget_detail, if (kept) ink else sub)
          setViewVisibility(R.id.widget_ask, if (day == null) View.GONE else View.VISIBLE)
          setContentDescription(R.id.widget_ask, config?.ask)
          setOnClickPendingIntent(R.id.widget_ask, open(context, "ask"))
        }
        setImageViewBitmap(R.id.widget_month, day?.let { month(it, small) })
      }
    }

    private fun month(day: JSONObject, small: Boolean): Bitmap {
      val bars = day.getJSONArray("bars")
      val dots = day.getJSONArray("kept")
      val today = day.getInt("today")
      val width = if (small) 132 else 316
      val height = if (small) 34 else 44
      val gap = if (small) 1.6f else 2.6f
      val step = (width + gap) / bars.length()
      val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { strokeWidth = 1.1f }
      val bitmap = Bitmap.createBitmap(width * 3, height * 3, Bitmap.Config.ARGB_8888)
      val canvas = Canvas(bitmap).apply { scale(3f, 3f) }
      for (i in 0 until bars.length()) {
        val future = i + 1 > today
        val inset = if (future) paint.strokeWidth / 2 else 0f
        val x = i * step
        // A coming day has spent nothing yet, so it is only a small outline.
        val h = if (future) 4.5f else maxOf(2.4f, (height - 9) * bars.getInt(i) / 100f)
        paint.style = if (future) Paint.Style.STROKE else Paint.Style.FILL
        paint.color = when {
          future -> 0xffc3cac7.toInt()
          i + 1 == today -> INK
          else -> 0xffb9c0bd.toInt()
        }
        canvas.drawRoundRect(x + inset, height - h + inset, x + step - gap - inset, height - inset, 2.4f, 2.4f, paint)
      }
      paint.style = Paint.Style.FILL
      paint.color = SAVED
      for (i in 0 until dots.length()) canvas.drawCircle((dots.getInt(i) - 0.5f) * step - gap / 2, 2.4f, 1.9f, paint)
      return bitmap
    }
  }
}
