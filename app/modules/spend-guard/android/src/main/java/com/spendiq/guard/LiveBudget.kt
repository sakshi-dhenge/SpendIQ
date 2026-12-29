package com.spendiq.guard

import android.app.Activity
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Typeface
import android.graphics.drawable.Icon
import android.os.Build
import android.os.Bundle
import android.text.SpannableString
import android.text.Spanned
import android.text.style.ForegroundColorSpan
import android.text.style.RelativeSizeSpan
import android.text.style.StyleSpan
import android.widget.RemoteViews
import androidx.annotation.ChecksSdkIntAtLeast
import androidx.annotation.RequiresApi
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.graphics.drawable.IconCompat
import java.util.Calendar
import kotlin.math.roundToInt

/**
 * The budget drawn by the phone itself: a chip in the status bar, or a Live Alert around the camera on a OnePlus.
 * It is aligned, animated and tapped like the phone's own, and needs no permission to draw over other apps.
 */
internal class LiveBudget(private val context: Context) {
  companion object {
    private const val CHANNEL = "budget_live"
    private const val ID = 2
    private const val NUDGE_CHANNEL = "budget_nudge"
    private const val NUDGE_ID = 3
    private const val NUDGE_MS = 8_000L
    /**
     * OnePlus and Oppo draw the icon and the amount beside the camera white, whatever colour the alert has. Their own keys,
     * not written down anywhere official, give both the budget's colour. Other phones ignore them.
     */
    private const val OPLUS_ICON = "oplus_small_icon"
    private const val OPLUS_TEXT = "oplus.shortCriticalTextColor"
    private const val PAST = 0xffa3222a.toInt()

    @ChecksSdkIntAtLeast(api = 36)
    fun supported() = Build.VERSION.SDK_INT >= 36
    @ChecksSdkIntAtLeast(api = 36)
    fun available(context: Context) = supported() && NotificationManagerCompat.from(context).run {
      areNotificationsEnabled() && getNotificationChannel(CHANNEL)?.importance != NotificationManager.IMPORTANCE_NONE
    }

    fun allowed(context: Context) = available(context) && NotificationManagerCompat.from(context).canPostPromotedNotifications()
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
    val midnight = Calendar.getInstance().apply {
      add(Calendar.DATE, 1)
      set(Calendar.HOUR_OF_DAY, 0)
      set(Calendar.MINUTE, 0)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
    }.timeInMillis
    val remaining = (midnight - System.currentTimeMillis()).coerceAtLeast(1L)
    fun alert() = base(CHANNEL, pkg, category, pill)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setCategory(NotificationCompat.CATEGORY_STATUS)
      .setTimeoutAfter(if (forMillis > 0) minOf(forMillis, remaining) else remaining)
    if (allowed(context)) {
      try {
        // The phone lays this one out itself and takes no drawing from an app. Its own bar is a thick stick beside a thin one,
        // so here the words do it alone. A line of its own above the title (setSubText) hides the text on a OnePlus.
        manager.notify(ID, alert()
          .setContentTitle(coloured(pill.title, pill.tone))
          .setShortCriticalText(pill.short)
          .setStyle(NotificationCompat.BigTextStyle().bigText(listOfNotNull(pill.detail, pill.aside).joinToString("\n")))
          .setRequestPromotedOngoing(true)
          .build())
        showing = pkg
        return
      } catch (_: SecurityException) {
        // Permission may have changed since the check. The ordinary alert needs no promotion.
      }
    }
    manager.notify(ID, alert().drawn(pill).setSilent(true).build())
    showing = pkg
  }

  /** Drops down over the open app with two soft buzzes and no sound, then goes by itself. The alert beside the camera stays. */
  fun nudge(pkg: String, category: String, pill: Pill, paying: Boolean = false) {
    if (Build.VERSION.SDK_INT < 26 || !NotificationManagerCompat.from(context).areNotificationsEnabled()) return
    manager.createNotificationChannel(
      NotificationChannel(NUDGE_CHANNEL, "When a budget is low or over", NotificationManager.IMPORTANCE_HIGH).apply {
        setSound(null, null)
        enableVibration(true)
        vibrationPattern = longArrayOf(0, 30, 110, 30)
        setShowBadge(false)
      }
    )
    manager.notify(NUDGE_ID, base(NUDGE_CHANNEL, pkg, category, pill)
      .drawn(pill, if (paying) "Before you pay: ${pill.detail}" else pill.detail)
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setCategory(NotificationCompat.CATEGORY_REMINDER)
      .setAutoCancel(true)
      .setTimeoutAfter(NUDGE_MS)
      .build())
  }

  private fun base(channel: String, pkg: String, category: String, pill: Pill): NotificationCompat.Builder {
    fun card(buying: Boolean = false) = PendingIntent.getActivity(
      context, if (buying) 1 else 0,
      Intent().setClassName(context, MOMENT_ACTIVITY)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION)
        .putExtra("pkg", pkg).putExtra("categoryId", category).putExtra("buying", buying),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    val colour = colourOf(pill)
    return NotificationCompat.Builder(context, channel)
      .setSmallIcon(IconCompat.createWithBitmap(iconBitmap(pill.icon, colour)))
      .setColor(colour)
      .addExtras(Bundle().apply {
        val bright = when (pill.tone) {
          "over" -> 0xfff5554f
          "low" -> 0xffeb9a24
          else -> 0xff30c07c
        }.toInt()
        putParcelable(OPLUS_ICON, Icon.createWithBitmap(iconBitmap(pill.icon, bright)))
        putInt(OPLUS_TEXT, bright)
      })
      .setContentTitle(pill.title)
      .setContentText(pill.detail)
      .setShowWhen(false)
      .setContentIntent(card())
      .addAction(0, pill.action, card(buying = true))
      .addAction(0, pill.notNow, PendingIntent.getActivity(
        context, 2, Intent(context, NotNowActivity::class.java), PendingIntent.FLAG_IMMUTABLE
      ))
  }

  /** Our own type and bar, inside the phone's own frame and above its buttons. */
  private fun NotificationCompat.Builder.drawn(pill: Pill, detail: String = pill.detail): NotificationCompat.Builder {
    val colour = colourOf(pill)
    val title = SpannableString(pill.title).apply {
      AMOUNT.find(pill.title)?.range?.let { at ->
        for (span in listOf(ForegroundColorSpan(colour), RelativeSizeSpan(1.4f), StyleSpan(Typeface.BOLD))) {
          setSpan(span, at.first, at.last + 1, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
        }
      }
    }
    val card = RemoteViews(context.packageName, R.layout.budget_alert).apply {
      setTextViewText(R.id.alert_title, title)
      setTextViewText(R.id.alert_detail, detail)
      setImageViewBitmap(R.id.alert_bar, bar(pill, colour))
    }
    return setContentText(detail)
      .setStyle(NotificationCompat.DecoratedCustomViewStyle())
      .setCustomContentView(card)
      .setCustomHeadsUpContentView(card)
      .setCustomBigContentView(card)
  }

  /** One even bar: what is spent in full colour, what is left in a pale one. Once over, the end past the budget is darker. */
  private fun bar(pill: Pill, colour: Int): Bitmap {
    // About as wide as the phone will show it, so stretching to fit leaves the ends round.
    val width = (context.resources.configuration.screenWidthDp - 96).coerceIn(200, 420).toFloat()
    val height = 6f
    val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    return Bitmap.createBitmap((width * 3).roundToInt(), (height * 3).roundToInt(), Bitmap.Config.ARGB_8888).also {
      Canvas(it).apply {
        scale(3f, 3f)
        val r = height / 2
        paint.color = if (pill.over > 0) PAST else colour and 0xffffff or 0x33000000
        drawRoundRect(0f, 0f, width, height, r, r, paint)
        paint.color = colour
        if (pill.over > 0) {
          val budget = width * (1 - pill.over).coerceIn(0.04f, 0.96f)
          drawPath(Path().apply { addRoundRect(0f, 0f, budget, height, floatArrayOf(r, r, 0f, 0f, 0f, 0f, r, r), Path.Direction.CW) }, paint)
        } else if (pill.fraction > 0) drawRoundRect(0f, 0f, maxOf(height, width * pill.fraction), height, r, r, paint)
      }
    }
  }

  /** Each is clear on the white of the notification list and on the black beside the camera. */
  private fun colourOf(pill: Pill) = when (pill.tone) {
    "over" -> 0xffe5484d
    "low" -> 0xffc77a00
    else -> 0xff1f9d61
  }.toInt()

  /** Updates the amount in place. Once swiped away it stays away until the next visit. */
  fun refresh(config: GuardConfig?) {
    if (!supported()) return
    val pkg = showing ?: return
    val category = config?.watched?.get(pkg) ?: return hide()
    val pill = config.livePill(category, pkg) ?: return hide()
    if (manager.activeNotifications.any { it.id == ID }) show(pkg, category, pill) else showing = null
  }

  fun hide() {
    showing = null
    manager.cancel(ID)
    manager.cancel(NUDGE_ID)
  }

  /** Android 17 takes a meaning instead of a colour, and paints the words green, amber or red itself. */
  private fun coloured(title: String, tone: String): CharSequence {
    if (Build.VERSION.SDK_INT < 37) return title
    val meaning = when (tone) {
      "over" -> Notification.SEMANTIC_STYLE_DANGER
      "low" -> Notification.SEMANTIC_STYLE_CAUTION
      else -> Notification.SEMANTIC_STYLE_SAFE
    }
    return SpannableString(title).apply {
      setSpan(Notification.createSemanticStyleAnnotation(meaning), 0, length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
    }
  }

  private fun iconBitmap(name: String, colour: Int): Bitmap {
    val size = 96
    return Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888).also {
      Canvas(it).apply {
        // The phone draws this as tall as it can, so leave room for it to match the amount beside it.
        scale(size / 30f, size / 30f)
        translate(3f, 3f)
        drawPath(iconPath(name), Paint(Paint.ANTI_ALIAS_FLAG).apply {
          color = colour
          style = Paint.Style.STROKE
          strokeWidth = 2f
          strokeJoin = Paint.Join.ROUND
          strokeCap = Paint.Cap.ROUND
        })
      }
    }
  }
}

/** A notification action must open an activity directly. The preview has no guard watching for a return home. */
class NotNowActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    LiveBudget(this).hide()
    startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    finish()
  }
}
