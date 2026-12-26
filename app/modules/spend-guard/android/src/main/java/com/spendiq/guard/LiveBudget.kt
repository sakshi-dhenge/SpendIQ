package com.spendiq.guard

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.os.Build
import androidx.annotation.ChecksSdkIntAtLeast
import androidx.annotation.RequiresApi
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.graphics.drawable.IconCompat
import kotlin.math.roundToInt

/**
 * The budget drawn by the phone itself: a chip in the status bar, or a Live Alert around the camera on a OnePlus.
 * It is aligned, animated and tapped like the phone's own, and needs no permission to draw over other apps.
 */
internal class LiveBudget(private val context: Context) {
  companion object {
    private const val CHANNEL = "budget_live"
    private const val ID = 2

    @ChecksSdkIntAtLeast(api = 36)
    fun supported() = Build.VERSION.SDK_INT >= 36
    @ChecksSdkIntAtLeast(api = 36)
    fun allowed(context: Context) = supported() &&
      NotificationManagerCompat.from(context).run { areNotificationsEnabled() && canPostPromotedNotifications() }
  }

  private val manager = requireNotNull(context.getSystemService(NotificationManager::class.java))
  private var showing: String? = null

  /** With [forMillis], Android takes it away by itself. */
  @RequiresApi(36)
  fun show(pkg: String, category: String, pill: Pill, forMillis: Long = 0) {
    // Silent, but not of low importance: phones may leave quiet notifications out of the status bar.
    manager.createNotificationChannel(
      NotificationChannel(CHANNEL, "Budget while you shop", NotificationManager.IMPORTANCE_DEFAULT).apply {
        setSound(null, null)
        enableVibration(false)
        setShowBadge(false)
      }
    )
    fun card(buying: Boolean) = PendingIntent.getActivity(
      context, if (buying) 1 else 0,
      Intent().setClassName(context, MOMENT_ACTIVITY)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION)
        .putExtra("pkg", pkg).putExtra("categoryId", category).putExtra("buying", buying),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    val color = if (pill.warning) 0xffb35c00.toInt() else 0xff111413.toInt()
    manager.notify(ID, NotificationCompat.Builder(context, CHANNEL)
      .setSmallIcon(IconCompat.createWithBitmap(iconBitmap(pill.icon)))
      .setContentTitle(pill.title)
      .setContentText(pill.detail)
      .setShortCriticalText(pill.short)
      .setRequestPromotedOngoing(true)
      .setOngoing(true)
      .setStyle(NotificationCompat.ProgressStyle()
        .addProgressSegment(NotificationCompat.ProgressStyle.Segment(100).setColor(color))
        .setProgress((pill.fraction * 100).roundToInt()))
      .setColor(color)
      .setShowWhen(false)
      .setOnlyAlertOnce(true)
      .setCategory(NotificationCompat.CATEGORY_STATUS)
      .setContentIntent(card(buying = false))
      .addAction(0, pill.action, card(buying = true))
      .setTimeoutAfter(forMillis)
      .build())
    showing = pkg
  }

  /** Updates the amount in place. Once swiped away it stays away until the next visit. */
  fun refresh(config: GuardConfig?) {
    if (!supported()) return
    val pkg = showing ?: return
    val category = config?.watched?.get(pkg) ?: return hide()
    val pill = config.pills[category] ?: return hide()
    if (manager.activeNotifications.any { it.id == ID }) show(pkg, category, pill) else showing = null
  }

  fun hide() {
    showing = null
    manager.cancel(ID)
  }

  private fun iconBitmap(name: String): Bitmap {
    val size = 96
    return Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888).also {
      Canvas(it).apply {
        // The phone draws this as tall as it can, so leave room for it to match the amount beside it.
        scale(size / 30f, size / 30f)
        translate(3f, 3f)
        drawPath(iconPath(name), Paint(Paint.ANTI_ALIAS_FLAG).apply {
          color = Color.WHITE
          style = Paint.Style.STROKE
          strokeWidth = 2f
          strokeJoin = Paint.Join.ROUND
          strokeCap = Paint.Cap.ROUND
        })
      }
    }
  }
}
