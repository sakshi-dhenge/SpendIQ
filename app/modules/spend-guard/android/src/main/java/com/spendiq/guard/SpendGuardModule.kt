package com.spendiq.guard

import android.Manifest
import android.app.AppOpsManager
import android.app.NotificationManager
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.ContextCompat
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

@Suppress("DEPRECATION")
internal fun Context.hasUsageAccess() =
  requireNotNull(getSystemService(AppOpsManager::class.java)).checkOpNoThrow(
    AppOpsManager.OPSTR_GET_USAGE_STATS, applicationInfo.uid, packageName
  ) == AppOpsManager.MODE_ALLOWED

/** Either the phone draws the budget for us, or we may draw over other apps. */
internal fun Context.canShowBudget() = LiveBudget.allowed(this) || Settings.canDrawOverlays(this)

class SpendGuardModule : Module() {
  private val context get() = requireNotNull(appContext.reactContext).applicationContext
  private var settingsRequest: Pair<String, Promise>? = null
  private var preview: PillWindow? = null

  override fun definition() = ModuleDefinition {
    Name("SpendGuard")

    AsyncFunction("permissions") {
      listOf("usage", "live", "overlay", "microphone", "notifications").associateWith(::permission)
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
        else -> {
          val runtime = when (name) {
            "microphone" -> Manifest.permission.RECORD_AUDIO
            "notifications", "live" -> Manifest.permission.POST_NOTIFICATIONS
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
      GuardConfig(json) // Validate before replacing the last usable configuration.
      check(context.guardPrefs().edit().putString(CONFIG, json).commit()) { "Cannot save guard config" }
    }

    AsyncFunction("start") {
      check(context.hasUsageAccess() && context.canShowBudget()) { "Grant usage access and a way to show the budget first" }
      check(context.guardPrefs().contains(CONFIG)) { "Configure the guard before starting" }
      ContextCompat.startForegroundService(context, Intent(context, GuardService::class.java))
      context.guardPrefs().edit().putBoolean(ENABLED, true).apply()
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("stop") {
      dismissPreview()
      context.guardPrefs().edit().putBoolean(ENABLED, false).apply()
      context.stopService(Intent(context, GuardService::class.java))
      Unit
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("isRunning") { GuardService.running }

    AsyncFunction("preview") { categoryId: String ->
      check(context.canShowBudget()) { "Grant a way to show the budget first" }
      val config = GuardConfig(requireNotNull(context.guardPrefs().getString(CONFIG, null)))
      val pkg = config.watched.entries.firstOrNull { it.value == categoryId }?.key ?: context.packageName
      dismissPreview()
      if (LiveBudget.allowed(context)) {
        // Phones hide an app's own live updates while it is open, so step aside to let the person see it.
        LiveBudget(context).show(pkg, categoryId, config.pills.getValue(categoryId), forMillis = 20_000)
        appContext.currentActivity?.moveTaskToBack(true)
      } else {
        preview = PillWindow(context).also { it.show(pkg, categoryId, config) }
      }
      Unit
    }.runOnQueue(Queues.MAIN)

    OnActivityEntersBackground { dismissPreview() }

    AsyncFunction("closeMoment") {
      appContext.currentActivity?.takeIf { it.javaClass.name == MOMENT_ACTIVITY }?.finish()
      Unit
    }.runOnQueue(Queues.MAIN)
  }

  private fun dismissPreview() {
    preview?.hide()
    preview = null
  }

  private fun permission(name: String): String {
    val granted = when (name) {
      "usage" -> context.hasUsageAccess()
      "live" -> if (!LiveBudget.supported()) return "unavailable" else LiveBudget.allowed(context)
      "overlay" -> if (Build.VERSION.SDK_INT < 26) return "unavailable" else Settings.canDrawOverlays(context)
      "microphone" -> context.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
      "notifications" -> requireNotNull(context.getSystemService(NotificationManager::class.java)).areNotificationsEnabled()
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
