package com.spendiq.guard

import android.content.Intent
import android.os.Build
import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.defaults.DefaultReactActivityDelegate
import expo.modules.ReactActivityDelegateWrapper

class MomentActivity : ReactActivity() {
  override fun getMainComponentName() = "moment"

  override fun createReactActivityDelegate() = ReactActivityDelegateWrapper(
    this,
    object : DefaultReactActivityDelegate(this, mainComponentName) {
      override fun getLaunchOptions() = Bundle().apply {
        putString("pkg", intent.getStringExtra("pkg"))
        putString("categoryId", intent.getStringExtra("categoryId"))
        putBoolean("buying", intent.getBooleanExtra("buying", false))
        putBoolean("typing", intent.getBooleanExtra("typing", false))
      }
    }
  )

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(null)
    if (Build.VERSION.SDK_INT >= 34) {
      overrideActivityTransition(OVERRIDE_TRANSITION_OPEN, 0, 0)
      overrideActivityTransition(OVERRIDE_TRANSITION_CLOSE, 0, 0)
    }
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    recreate() // A reused singleTask must mount the new visit's initial props.
  }

  @Suppress("DEPRECATION")
  override fun onBackPressed() = finish()

  @Suppress("DEPRECATION")
  override fun finish() {
    super.finish()
    if (Build.VERSION.SDK_INT < 34) overridePendingTransition(0, 0)
  }
}
