package com.spendiq.guard

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.drawable.Icon
import android.net.Uri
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
import org.json.JSONObject

/** What an alert or a banner says, and the budget it draws. */
internal class Said(
  val title: String, val detail: String, val fraction: Float, val over: Float, val tone: String, val icon: String
) {
  constructor(json: JSONObject) : this(
    json.getString("title"), json.getString("detail"), json.getDouble("fraction").toFloat(), json.getDouble("over").toFloat(),
    json.getString("tone"), json.getString("icon")
  )
}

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
    private const val PAID_ID = 4
    /** Long enough to find in the list once the payment app is closed. */
    private const val PAID_MS = 10 * 60_000L
    /**
     * OnePlus and Oppo draw the icon and the amount beside the camera white, whatever colour the alert has. Their own keys,
     * not written down anywhere official, give both the budget's colour. Other phones ignore them.
     */
    private const val OPLUS_ICON = "oplus_small_icon"
    private const val OPLUS_TEXT = "oplus.shortCriticalTextColor"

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
    val said = pill.saying(pill.title, pill.detail)
    fun alert() = base(CHANNEL, said, card(pkg, category))
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setCategory(NotificationCompat.CATEGORY_STATUS)
      .setTimeoutAfter(if (forMillis > 0) minOf(forMillis, remaining) else remaining)
    if (allowed(context)) {
      try {
        // The phone lays this one out itself, in its own large type: two short lines, for one that wraps reads as clutter.
        // Its bar is a thick stick beside a thin one, unless each part is coloured by us and progress styles none of them.
        // A line above the title (setSubText) hides the text on a OnePlus.
        manager.notify(ID, alert()
          .setContentTitle(coloured(pill.title, pill.tone))
          .setShortCriticalText(pill.short)
          .setStyle(NotificationCompat.ProgressStyle().setStyledByProgress(false).setProgressSegments(
            parts(said).map { (share, colour) -> NotificationCompat.ProgressStyle.Segment((share * 1000).roundToInt()).setColor(colour) }
          ))
          .setRequestPromotedOngoing(true)
          .build())
        showing = pkg
        return
      } catch (_: SecurityException) {
        // Permission may have changed since the check. The ordinary alert needs no promotion.
      }
    }
    manager.notify(ID, alert().drawn(said).setSilent(true).build())
    showing = pkg
  }

  /**
   * Drops down over the open app and goes by itself. The amount spent is beside the camera then, so this one leads with the
   * difference. As a payment app opens, the alert has made way for it and the amount is said here.
   */
  fun nudge(pkg: String, category: String, pill: Pill, paying: Boolean = false): Boolean {
    val nudge = pill.nudge ?: return false
    return drop(
      NUDGE_ID, pill.saying(nudge.title, if (paying) nudge.before else nudge.detail), card(pkg, category), NUDGE_MS,
      skip = card(pkg, category, skipping = true)
    )
  }

  /** What a payment that just left did to the month. It isn't about the open app, so `hide` leaves it. */
  fun paid(said: Said, category: String) = drop(
    PAID_ID, said,
    PendingIntent.getActivity(
      context, 1,
      Intent(Intent.ACTION_VIEW, Uri.parse("spendiq://category/$category")).setPackage(context.packageName)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    ),
    PAID_MS
  )

  /** Two soft buzzes and no sound. False when the phone doesn't let us. [skip] is its one button. */
  private fun drop(id: Int, said: Said, tap: PendingIntent, forMillis: Long, skip: PendingIntent? = null): Boolean {
    if (Build.VERSION.SDK_INT < 26 || !NotificationManagerCompat.from(context).areNotificationsEnabled()) return false
    manager.createNotificationChannel(
      NotificationChannel(NUDGE_CHANNEL, "When a budget is low or over", NotificationManager.IMPORTANCE_HIGH).apply {
        setSound(null, null)
        enableVibration(true)
        vibrationPattern = longArrayOf(0, 30, 110, 30)
        setShowBadge(false)
      }
    )
    // They can switch this one kind off in the phone's settings.
    if (manager.getNotificationChannel(NUDGE_CHANNEL)?.importance == NotificationManager.IMPORTANCE_NONE) return false
    manager.notify(id, base(NUDGE_CHANNEL, said, tap)
      .drawn(said)
      .apply { if (skip != null) addAction(0, "Skip it", skip) }
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setCategory(NotificationCompat.CATEGORY_REMINDER)
      .setAutoCancel(true)
      .setTimeoutAfter(forMillis)
      .build())
    return true
  }

  private fun Pill.saying(title: String, detail: String) = Said(title, detail, fraction, over, tone, icon)

  /** Opens our card over the shop, or straight at "About how much was it?". Android tells the two apart by their number, not by their extras. */
  private fun card(pkg: String, category: String, skipping: Boolean = false) = PendingIntent.getActivity(
    context, if (skipping) 2 else 0,
    Intent().setClassName(context, MOMENT_ACTIVITY)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION)
      .putExtra("pkg", pkg).putExtra("categoryId", category).putExtra("skip", skipping),
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
  )

  private fun base(channel: String, said: Said, tap: PendingIntent): NotificationCompat.Builder {
    val colour = colourOf(said)
    return NotificationCompat.Builder(context, channel)
      .setSmallIcon(IconCompat.createWithBitmap(iconBitmap(said.icon, colour)))
      .setColor(colour)
      .addExtras(Bundle().apply {
        val bright = when (said.tone) {
          "over" -> 0xfff5554f
          "low" -> 0xffeb9a24
          else -> 0xff30c07c
        }.toInt()
        putParcelable(OPLUS_ICON, Icon.createWithBitmap(iconBitmap(said.icon, bright)))
        putInt(OPLUS_TEXT, bright)
      })
      .setContentTitle(said.title)
      .setContentText(said.detail)
      .setShowWhen(false)
      .setContentIntent(tap)
  }

  /** Our own type and bar, inside the phone's own frame. */
  private fun NotificationCompat.Builder.drawn(said: Said): NotificationCompat.Builder {
    val colour = colourOf(said)
    val title = SpannableString(said.title).apply {
      AMOUNT.find(said.title)?.range?.let { at ->
        for (span in listOf(ForegroundColorSpan(colour), RelativeSizeSpan(1.4f), StyleSpan(Typeface.BOLD))) {
          setSpan(span, at.first, at.last + 1, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
        }
      }
    }
    val card = RemoteViews(context.packageName, R.layout.budget_alert).apply {
      setTextViewText(R.id.alert_title, title)
      setTextViewText(R.id.alert_detail, said.detail)
      setImageViewBitmap(R.id.alert_bar, bar(said))
    }
    return setStyle(NotificationCompat.DecoratedCustomViewStyle())
      .setCustomContentView(card)
      .setCustomHeadsUpContentView(card)
      .setCustomBigContentView(card)
  }

  /** One even bar, with a small gap where its colour begins. */
  private fun bar(said: Said): Bitmap {
    // About as wide as the phone will show it, so stretching to fit leaves the ends round.
    val width = (context.resources.configuration.screenWidthDp - 96).coerceIn(200, 420).toFloat()
    val height = 6f
    val gap = 3f
    val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    val parts = parts(said)
    return Bitmap.createBitmap((width * 3).roundToInt(), (height * 3).roundToInt(), Bitmap.Config.ARGB_8888).also {
      Canvas(it).apply {
        scale(3f, 3f)
        var x = 0f
        for ((share, colour) in parts) {
          val end = x + (width - gap * (parts.size - 1)) * share
          paint.color = colour
          drawRoundRect(x, 0f, end, height, height / 2, height / 2, paint)
          x = end + gap
        }
      }
    }
  }

  /**
   * The month's bar, here and everywhere in the app: what is within the budget is grey, and the colour is the one amount that
   * matters, what is left or what is over.
   */
  private fun parts(said: Said): List<Pair<Float, Int>> {
    val coloured = if (said.over > 0) said.over else 1 - said.fraction
    // However small, it has to be seen, and so has the rest.
    val share = if (coloured <= 0) 0f else coloured.coerceIn(0.03f, 0.97f)
    val within = (if (dark()) 0xff6b7470 else 0xffcdd4d0).toInt()
    return listOf(1 - share to within, share to colourOf(said)).filter { it.first > 0 }
  }

  private fun dark() =
    context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES

  /** Clear on the white of the notification list, and as light as the phone's own red, amber and green once the list is dark. */
  private fun colourOf(said: Said): Int {
    val dark = dark()
    return when (said.tone) {
      "over" -> if (dark) 0xffff7b70 else 0xffe5484d
      "low" -> if (dark) 0xffffb547 else 0xffc77a00
      else -> if (dark) 0xff5bd08c else 0xff1f9d61
    }.toInt()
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
