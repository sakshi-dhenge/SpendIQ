package com.spendiq.guard

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import androidx.core.content.ContextCompat

/** Brings the budget back after a restart of the phone or an app update, unless the person switched it off. */
class RestartReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != Intent.ACTION_BOOT_COMPLETED && intent.action != Intent.ACTION_MY_PACKAGE_REPLACED) return
    val prefs = context.guardPrefs()
    if (prefs.isOff() || !prefs.contains(CONFIG) || !context.hasUsageAccess() || !context.canShowBudget()) return
    try {
      ContextCompat.startForegroundService(context, Intent(context, GuardService::class.java))
    } catch (error: IllegalStateException) {
      Log.w("SpendGuard", "Android refused to restart the guard", error)
    }
  }
}
