package com.spendiq.guard

import android.content.Intent
import com.facebook.react.HeadlessJsTaskService
import com.facebook.react.bridge.Arguments
import com.facebook.react.jstasks.HeadlessJsTaskConfig

/** Runs `readPaid` in `whileClosed.ts`. `GuardService` starts it when a text arrives soon after they were in a shop. */
class PaidTask : HeadlessJsTaskService() {
  override fun getTaskConfig(intent: Intent?) = HeadlessJsTaskConfig("spendiq-paid", Arguments.createMap(), 25_000, true)

  /** A text that is only read later is old news, so Android need not start this again. */
  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    super.onStartCommand(intent, flags, startId)
    return START_NOT_STICKY
  }
}
