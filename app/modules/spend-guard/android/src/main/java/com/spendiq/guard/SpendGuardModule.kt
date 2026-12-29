package com.spendiq.guard

import android.Manifest
import android.app.AppOpsManager
import android.app.NotificationManager
import android.app.usage.UsageStatsManager
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.ContextCompat
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONObject

@Suppress("DEPRECATION")
internal fun Context.hasUsageAccess() =
  requireNotNull(getSystemService(AppOpsManager::class.java)).checkOpNoThrow(
    AppOpsManager.OPSTR_GET_USAGE_STATS, applicationInfo.uid, packageName
  ) == AppOpsManager.MODE_ALLOWED

/** Either the phone draws the budget for us, or we may draw over other apps. */
internal fun Context.canShowBudget() = LiveBudget.available(this) || Settings.canDrawOverlays(this)

private const val USAGE_KEPT_MS = 2 * 365 * 86_400_000L

/** When the person last opened this app, in epoch milliseconds, or null when the phone can't say. */
internal fun Context.lastUsed(pkg: String): Long? {
  if (!hasUsageAccess()) return null
  val now = System.currentTimeMillis()
  return requireNotNull(getSystemService(UsageStatsManager::class.java))
    .queryUsageStats(UsageStatsManager.INTERVAL_YEARLY, now - USAGE_KEPT_MS, now)
    .orEmpty().filter { it.packageName == pkg }.maxOfOrNull { it.lastTimeUsed }
    ?.takeIf { it > now - USAGE_KEPT_MS }
}

/** Every app with an icon to open, by the name under it. */
@Suppress("DEPRECATION")
internal fun Context.launcherApps(): List<Map<String, String>> =
  packageManager.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
    .distinctBy { it.activityInfo.packageName }
    .map { mapOf("pkg" to it.activityInfo.packageName, "label" to it.loadLabel(packageManager).toString()) }

/** Whether a call, or another app, has the microphone. Android then gives us silence without saying so. */
internal fun Context.microphoneTaken(): Boolean {
  val audio = requireNotNull(getSystemService(AudioManager::class.java))
  return audio.mode == AudioManager.MODE_IN_CALL || audio.mode == AudioManager.MODE_IN_COMMUNICATION ||
    (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && audio.activeRecordingConfigurations.any { it.isClientSilenced })
}

class SpendGuardModule : Module() {
  private val context get() = requireNotNull(appContext.reactContext).applicationContext
  private var settingsRequest: Pair<String, Promise>? = null
  private var preview: PillWindow? = null
  private var inboxWatch: InboxWatch? = null
  private val mail = MailAccess()

  override fun definition() = ModuleDefinition {
    Name("SpendGuard")
    Events(INBOX_CHANGED)

    AsyncFunction("permissions") {
      listOf("usage", "live", "overlay", "microphone", "notifications", "messages").associateWith(::permission)
    }

    AsyncFunction("request") { name: String, promise: Promise ->
      check(settingsRequest == null) { "Return from Settings before requesting another permission" }
      val current = permission(name)
      when {
        current != "denied" -> promise.resolve(current)
        name == "usage" -> openSettings(Settings.ACTION_USAGE_ACCESS_SETTINGS, name, promise)
        name == "live" && permission("notifications") == "granted" ->
          openSettings(Settings.ACTION_APP_NOTIFICATION_PROMOTION_SETTINGS, name, promise)
        name == "overlay" -> openSettings(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, name, promise)
        name == "notifications" && Build.VERSION.SDK_INT < 33 ->
          openSettings(Settings.ACTION_APP_NOTIFICATION_SETTINGS, name, promise)
        // After two refusals Android shows no prompt, so only the app's own settings page can change it.
        name == "messages" && isBlocked(Manifest.permission.READ_SMS) ->
          openSettings(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, name, promise)
        else -> {
          val runtime = when (name) {
            "microphone" -> Manifest.permission.RECORD_AUDIO
            "notifications", "live" -> Manifest.permission.POST_NOTIFICATIONS
            "messages" -> Manifest.permission.READ_SMS
            else -> error("Unknown permission")
          }
          requireNotNull(appContext.permissions).askForPermissions({
            promise.resolve(permission(name))
          }, runtime)
        }
      }
    }.runOnQueue(Queues.MAIN)

    OnActivityEntersForeground {
      settingsRequest?.let { (name, promise) ->
        settingsRequest = null
        promise.resolve(permission(name))
      }
    }

    AsyncFunction("configure") { json: String ->
      val config = GuardConfig(json) // Validate before replacing the last usable configuration.
      check(context.guardPrefs().edit().putString(CONFIG, json).commit()) { "Cannot save guard config" }
      BudgetWidget.refresh(context, config)
    }

    AsyncFunction("pinWidget") { mode: String -> BudgetWidget.pin(context, mode) }.runOnQueue(Queues.MAIN)

    AsyncFunction("start") { enable: Boolean ->
      if (!enable && context.guardPrefs().isOff()) return@AsyncFunction
      check(context.hasUsageAccess() && context.canShowBudget()) { "Grant usage access and a way to show the budget first" }
      check(context.guardPrefs().contains(CONFIG)) { "Configure the guard before starting" }
      // Saved first, because the service reads it as it starts.
      if (enable) context.guardPrefs().edit().remove(OFF).remove(PAUSED_ON).apply()
      ContextCompat.startForegroundService(context, Intent(context, GuardService::class.java))
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("stop") {
      dismissPreview()
      context.guardPrefs().edit().putBoolean(OFF, true).apply()
      context.stopService(Intent(context, GuardService::class.java))
      Unit
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("isRunning") { GuardService.running }

    AsyncFunction("isOn") { !context.guardPrefs().isOff() && !context.guardPrefs().isPaused() }

    AsyncFunction("preview") { categoryId: String ->
      check(context.canShowBudget()) { "Grant a way to show the budget first" }
      val config = GuardConfig(requireNotNull(context.guardPrefs().getString(CONFIG, null)))
      val pkg = config.watched.entries.firstOrNull { it.value == categoryId }?.key ?: context.packageName
      dismissPreview()
      val pill = config.pills[categoryId] ?: return@AsyncFunction
      if (LiveBudget.available(context)) {
        // Phones hide an app's own live updates while it is open, so step aside to let the person see it.
        LiveBudget(context).run {
          show(pkg, categoryId, pill, forMillis = 20_000)
          nudge(pkg, categoryId, pill)
        }
        appContext.currentActivity?.moveTaskToBack(true)
      } else {
        preview = PillWindow(context).also { it.show(pkg, categoryId, config) }
      }
      Unit
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("paid") { json: String ->
      if (context.guardPrefs().isOff() || context.guardPrefs().isPaused()) return@AsyncFunction
      val said = JSONObject(json)
      LiveBudget(context).paid(Said(said), said.getString("categoryId"))
    }

    AsyncFunction("microphoneTaken") { context.microphoneTaken() }

    AsyncFunction("apps") { context.launcherApps() }

    AsyncFunction("visits") { context.guardPrefs().visits() }

    AsyncFunction("nudges") { context.guardPrefs().nudges() }

    AsyncFunction("messagesSince") { since: Long ->
      check(permission("messages") == "granted") { "Allow messages first" }
      context.messagesSince(since)
    }

    OnStartObserving(INBOX_CHANGED) {
      if (inboxWatch == null && permission("messages") == "granted") {
        inboxWatch = InboxWatch(context) { sendEvent(INBOX_CHANGED) }.also { it.start() }
      }
    }

    OnStopObserving(INBOX_CHANGED) { stopInboxWatch() }

    OnDestroy { stopInboxWatch() }

    AsyncFunction("lastUsed") { pkg: String -> context.lastUsed(pkg) }

    AsyncFunction("openApp") { pkg: String ->
      val intent = context.packageManager.getLaunchIntentForPackage(pkg)
      intent?.let { context.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
      intent != null
    }.runOnQueue(Queues.MAIN)

    OnActivityEntersBackground { dismissPreview() }

    AsyncFunction("mailToken") { account: String?, ask: Boolean, promise: Promise ->
      val activity = appContext.currentActivity
      check(activity != null || !ask) { "Open the app first" }
      mail.token(context, activity, account, ask, promise)
    }.runOnQueue(Queues.MAIN)

    OnActivityResult { activity, result -> mail.answered(activity, result.requestCode, result.data) }

    AsyncFunction("clearMailToken") { token: String, promise: Promise -> mail.forget(context, token, promise) }

    AsyncFunction("revokeMail") { account: String, promise: Promise -> mail.revoke(context, account, promise) }

    AsyncFunction("closeMoment") {
      appContext.currentActivity?.takeIf { it.javaClass.name == MOMENT_ACTIVITY }?.finish()
      Unit
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("leaveApp") {
      appContext.currentActivity?.takeIf { it.javaClass.name == MOMENT_ACTIVITY }?.run {
        startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        finish()
      }
      Unit
    }.runOnQueue(Queues.MAIN)
  }

  private fun dismissPreview() {
    preview?.hide()
    preview = null
  }

  private fun stopInboxWatch() {
    inboxWatch?.stop()
    inboxWatch = null
  }

  private fun isBlocked(runtime: String): Boolean {
    var blocked = false
    requireNotNull(appContext.permissions).getPermissions({ blocked = it[runtime]?.canAskAgain == false }, runtime)
    return blocked
  }

  private fun permission(name: String): String {
    val granted = when (name) {
      "usage" -> context.hasUsageAccess()
      "live" -> if (!LiveBudget.supported()) return "unavailable" else LiveBudget.allowed(context)
      "overlay" -> if (Build.VERSION.SDK_INT < 26) return "unavailable" else Settings.canDrawOverlays(context)
      "microphone" -> context.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
      "notifications" -> requireNotNull(context.getSystemService(NotificationManager::class.java)).areNotificationsEnabled()
      "messages" -> if (!context.canAskForMessages()) return "unavailable" else
        context.checkSelfPermission(Manifest.permission.READ_SMS) == PackageManager.PERMISSION_GRANTED
      else -> return "unavailable"
    }
    return if (granted) "granted" else "denied"
  }

  private fun openSettings(action: String, name: String, promise: Promise) {
    val activity = requireNotNull(appContext.currentActivity)
    val intent = if (name == "notifications" || name == "live") {
      Intent(action).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
    } else {
      Intent(action, Uri.parse("package:${context.packageName}"))
    }
    try {
      activity.startActivity(intent)
    } catch (_: ActivityNotFoundException) {
      try {
        activity.startActivity(Intent(action))
      } catch (_: ActivityNotFoundException) {
        promise.resolve("unavailable")
        return
      }
    }
    settingsRequest = name to promise
  }
}
