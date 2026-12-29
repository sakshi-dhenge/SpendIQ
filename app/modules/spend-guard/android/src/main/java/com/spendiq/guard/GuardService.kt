package com.spendiq.guard

import android.Manifest
import android.app.KeyguardManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.content.res.Configuration
import android.media.AudioManager
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import android.util.Log
import android.view.WindowManager
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject

class GuardService : Service() {
  companion object {
    private const val CHANNEL = "budget_guard"
    private const val PAUSE = "com.spendiq.guard.PAUSE"
    private const val RESUME = "com.spendiq.guard.RESUME"
    private const val LOOK_BACK_MS = 10_000L
    private const val PAID_TASK = "com.spendiq.guard.PaidTask"
    /** How long after a shop or a payment app was open a text can still be about a payment made there. As `FRESH` in `nudge.ts`. */
    private const val PAID_WITHIN_MS = 15 * 60_000L
    /** The phone announces one text several times. */
    private const val TEXT_SETTLES_MS = 1_500L
    @Volatile var running = false
      private set
  }

  private val scope = MainScope()
  private var polling: Job? = null
  private val tracker = ForegroundTracker()
  private val overlay by lazy { PillWindow(this) }
  private val live by lazy { LiveBudget(this) }
  private val pause by lazy { PauseWindow(this) }
  private val prefs by lazy { guardPrefs() }
  private val usage by lazy { requireNotNull(getSystemService(UsageStatsManager::class.java)) }
  private val power by lazy { requireNotNull(getSystemService(PowerManager::class.java)) }
  private val lock by lazy { requireNotNull(getSystemService(KeyguardManager::class.java)) }
  private val audio by lazy { requireNotNull(getSystemService(AudioManager::class.java)) }
  private var config: GuardConfig? = null

  private var lastWidget: JSONObject? = null
  private var saidPaused = false
  private var inbox: InboxWatch? = null
  private var reading: Job? = null
  private var spentAt = 0L

  private val changes = SharedPreferences.OnSharedPreferenceChangeListener { _, key ->
    if (key == CONFIG) {
      val before = config
      config = readConfig()
      // Whoever has just asked for the pause wants to see it, also when today's was already shown.
      if (before?.pause == false && config?.pause == true) prefs.edit().remove(NUDGED).apply()
      lastWidget = config?.widget()
      overlay.refresh(config)
      live.refresh(config)
    }
  }

  private val screen = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
      when (intent.action) {
        Intent.ACTION_SCREEN_OFF -> suspendPolling()
        Intent.ACTION_TIME_TICK, Intent.ACTION_DATE_CHANGED, Intent.ACTION_TIME_CHANGED,
        Intent.ACTION_TIMEZONE_CHANGED, Intent.ACTION_USER_PRESENT -> {
          if (intent.action == Intent.ACTION_TIME_TICK && !power.isInteractive) return
          startPolling()
          val current = config?.widget()
          if (intent.action == Intent.ACTION_TIME_TICK && current == lastWidget) return
          lastWidget = current
          BudgetWidget.refresh(context, config)
          live.refresh(config)
          if (intent.action != Intent.ACTION_TIME_TICK) overlay.refresh(config)
        }
        else -> startPolling()
      }
    }
  }

  override fun onBind(intent: Intent?) = null

  override fun onCreate() {
    super.onCreate()
    config = readConfig()
    prefs.registerOnSharedPreferenceChangeListener(changes)
    ContextCompat.registerReceiver(this, screen, IntentFilter().apply {
      addAction(Intent.ACTION_TIME_TICK)
      addAction(Intent.ACTION_DATE_CHANGED)
      addAction(Intent.ACTION_TIME_CHANGED)
      addAction(Intent.ACTION_TIMEZONE_CHANGED)
      addAction(Intent.ACTION_SCREEN_OFF)
      addAction(Intent.ACTION_SCREEN_ON)
      addAction(Intent.ACTION_USER_PRESENT)
    }, ContextCompat.RECEIVER_NOT_EXPORTED)
  }

  /** What the phone requires while we watch. Paused, it is also the way back. */
  private fun notice(paused: Boolean): Notification {
    val button = PendingIntent.getService(
      this, 0, Intent(this, GuardService::class.java).setAction(if (paused) RESUME else PAUSE), PendingIntent.FLAG_IMMUTABLE
    )
    return NotificationCompat.Builder(this, CHANNEL)
      .setSmallIcon(R.drawable.spend_guard_status)
      .setContentTitle(if (paused) "Budget alerts are paused" else "Budget alerts are on")
      .setContentText(if (paused) "They come back tomorrow" else null)
      .setOngoing(true)
      .setSilent(true)
      .setPriority(NotificationCompat.PRIORITY_LOW)
      .addAction(0, if (paused) "Turn on" else "Pause for today", button)
      .build()
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      PAUSE -> prefs.edit().putInt(PAUSED_ON, dayNumber()).apply()
      RESUME -> prefs.edit().remove(PAUSED_ON).apply()
    }
    val manager = requireNotNull(getSystemService(NotificationManager::class.java))
    if (Build.VERSION.SDK_INT >= 26) {
      manager.createNotificationChannel(NotificationChannel(
        CHANNEL, "Budget reminders", NotificationManager.IMPORTANCE_LOW
      ).apply { setShowBadge(false) })
    }
    saidPaused = prefs.isPaused()
    val notification = notice(saidPaused)
    try {
      if (Build.VERSION.SDK_INT >= 34) {
        startForeground(1, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
      } else {
        startForeground(1, notification)
      }
    } catch (error: IllegalStateException) {
      // Android 12+ can refuse when it restarts us in the background. The app starts the guard when it next opens.
      Log.w("SpendGuard", "Android refused the foreground service", error)
      stopSelf()
      return START_NOT_STICKY
    }
    // Checked only now: Android crashes an app whose foreground service stops before it is shown.
    if (config == null || prefs.isOff()) {
      stopSelf()
      return START_NOT_STICKY
    }
    running = true
    if (saidPaused) suspendPolling() else startPolling()
    return START_STICKY
  }

  private fun startPolling() {
    if (!running || prefs.isPaused()) return
    // They may have allowed it a moment ago.
    watchTexts()
    if (polling?.isActive == true || !power.isInteractive) return
    // The clock's own tick gets here on the next day.
    if (saidPaused) {
      saidPaused = false
      getSystemService(NotificationManager::class.java)?.notify(1, notice(false))
    }
    polling = scope.launch {
      // Usage events can arrive after their timestamp. Overlap reads, but consume each resume once.
      // The first read reaches further back: after Android kills us, the watched app may open while we restart.
      var lastResume = System.currentTimeMillis() - LOOK_BACK_MS
      try {
        while (isActive && power.isInteractive) {
          // The phone can still call itself locked when it says the person is back, so wait here instead of giving up.
          if (lock.isKeyguardLocked) {
            delay(250)
            continue
          }
          val now = System.currentTimeMillis()
          if (lastResume > now) lastResume = now - 2000L
          val start = maxOf(lastResume + 1, now - LOOK_BACK_MS)
          val events = withContext(Dispatchers.IO) {
            if (!hasUsageAccess() || !canShowBudget()) {
              throw SecurityException("Guard access revoked")
            }
            if (start < now) usage.queryEvents(start, now) else null
          }
          if (lock.isKeyguardLocked) continue
          val event = UsageEvents.Event()
          while (events?.hasNextEvent() == true && events.getNextEvent(event)) {
            if (event.eventType != UsageEvents.Event.ACTIVITY_RESUMED) continue
            lastResume = event.timeStamp
            val pkg = event.packageName
            val moment = pkg == packageName && event.className == MOMENT_ACTIVITY
            val active = config ?: continue
            val category = active.watched[pkg]?.takeIf(active.pills::containsKey)
            if (category != null || pkg in active.payments) spentAt = event.timeStamp
            when (tracker.resumed(pkg, category != null, moment, pkg in active.payments, event.timeStamp)) {
              ForegroundTracker.Change.ENTER -> show(pkg, requireNotNull(category), active)
              ForegroundTracker.Change.PAY -> paying(active)
              ForegroundTracker.Change.LEAVE -> hide()
              // The card is open, so the amount above it has done its job.
              ForegroundTracker.Change.NONE -> if (moment) hide()
            }
          }
          delay(500)
        }
      } catch (error: SecurityException) {
        Log.w("SpendGuard", "Guard access lost", error)
        stopSelf()
      } catch (error: WindowManager.BadTokenException) {
        Log.w("SpendGuard", "Overlay rejected by Android", error)
        stopSelf()
      } finally {
        if (isActive) {
          tracker.clear()
          hide()
        }
      }
    }
  }

  private fun suspendPolling() {
    polling?.cancel()
    polling = null
    tracker.clear()
    hide()
  }

  private fun show(pkg: String, category: String, config: GuardConfig) {
    prefs.addVisit(pkg)
    val pill = config.pills[category] ?: return hide()
    val alert = LiveBudget.available(this)
    if (alert) live.show(pkg, category, pill)
    if (!warn(pkg, category, pill, config.pause) && !alert) overlay.show(pkg, category, config)
  }

  /** Says once a day, over the shop, that a budget is low or over. True when it did. */
  private fun warn(pkg: String, category: String, pill: Pill, pauses: Boolean): Boolean {
    val nudge = pill.nudge ?: return false
    val first = firstToday("$pkg ${pill.tone}")
    val stop = pauses && pill.tone == "over" && !inCall() && Settings.canDrawOverlays(this) && firstToday("$pkg pause")
    // The pause has said it already.
    if (stop && pause.show(nudge)) return true
    // During a call the amount waits behind it, out of sight, so the banner is all they see.
    return (first || inCall()) && banner(pkg, category, pill)
  }

  /** The alert makes way for the payment, and a budget that is low or over gets one last word before the money goes. */
  private fun paying(config: GuardConfig) {
    hide()
    val pkg = tracker.visiting() ?: return
    val category = config.watched[pkg] ?: return
    val pill = config.pills[category] ?: return
    banner(pkg, category, pill, paying = true)
  }

  /** Counted only when the phone let it through, so "5 of 12 nudges" is about banners they could see. */
  private fun banner(pkg: String, category: String, pill: Pill, paying: Boolean = false): Boolean {
    val shown = live.nudge(pkg, category, pill, paying)
    if (shown) prefs.addNudge(pkg)
    return shown
  }

  /** The bank's text is the only sign that a payment went through. The app reads it and says what it did to the month. */
  private fun watchTexts() {
    if (inbox != null || checkSelfPermission(Manifest.permission.READ_SMS) != PackageManager.PERMISSION_GRANTED) return
    inbox = InboxWatch(this) {
      if (tracker.visiting() == null && System.currentTimeMillis() - spentAt > PAID_WITHIN_MS) return@InboxWatch
      reading?.cancel()
      reading = scope.launch {
        delay(TEXT_SETTLES_MS)
        if (prefs.isPaused()) return@launch
        try {
          startService(Intent().setClassName(this@GuardService, PAID_TASK))
        } catch (error: IllegalStateException) {
          Log.w("SpendGuard", "Android refused to read the payment", error)
        }
      }
    }.also { it.start() }
  }

  /** A banner each time they open the app would only teach them to swipe it away. */
  private fun firstToday(what: String): Boolean {
    val today = "${dayNumber()} "
    val seen = prefs.getStringSet(NUDGED, null).orEmpty().filter { it.startsWith(today) }.toSet()
    if (today + what in seen) return false
    prefs.edit().putStringSet(NUDGED, seen + (today + what)).apply()
    return true
  }

  /** The phone gives the place beside the camera to a call. */
  private fun inCall() = audio.mode == AudioManager.MODE_IN_CALL || audio.mode == AudioManager.MODE_IN_COMMUNICATION

  private fun hide() {
    overlay.hide()
    pause.hide()
    live.hide()
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    overlay.position()
  }

  override fun onDestroy() {
    running = false
    unregisterReceiver(screen)
    inbox?.stop()
    prefs.unregisterOnSharedPreferenceChangeListener(changes)
    scope.cancel()
    suspendPolling()
    super.onDestroy()
  }
}
