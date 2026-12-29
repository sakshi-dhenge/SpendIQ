package com.spendiq.guard

import android.animation.ValueAnimator
import android.content.Context
import android.content.Intent
import android.graphics.PixelFormat
import android.hardware.display.DisplayManager
import android.os.Build
import android.view.Display
import android.view.Gravity
import android.view.WindowManager
import android.view.WindowManager.LayoutParams
import android.view.animation.PathInterpolator
import androidx.core.view.WindowInsetsCompat

/** A service has no screen of its own, so newer phones want to be told which one a window over other apps is for. */
internal fun Context.overlayContext() = if (Build.VERSION.SDK_INT >= 30) {
  val displays = requireNotNull(getSystemService(DisplayManager::class.java))
  val display = requireNotNull(displays.getDisplay(Display.DEFAULT_DISPLAY))
  createDisplayContext(display).createWindowContext(LayoutParams.TYPE_APPLICATION_OVERLAY, null)
} else this

/**
 * For phones without live alerts. It covers whatever the app keeps at its top, so it says the amount once and leaves.
 */
internal class PillWindow(private val context: Context) {
  private val windowContext = context.overlayContext()
  private val manager = requireNotNull(windowContext.getSystemService(WindowManager::class.java))
  private var view: PillView? = null
  private var showingPackage = ""
  private var showingCategory = ""
  private val params = LayoutParams(
    0, 0, LayoutParams.TYPE_APPLICATION_OVERLAY,
    LayoutParams.FLAG_NOT_FOCUSABLE or LayoutParams.FLAG_LAYOUT_IN_SCREEN,
    PixelFormat.TRANSLUCENT
  ).apply {
    gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
    if (Build.VERSION.SDK_INT >= 28) layoutInDisplayCutoutMode = LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
    if (Build.VERSION.SDK_INT >= 30) setFitInsetsTypes(0)
  }

  fun show(pkg: String, category: String, config: GuardConfig) {
    hide()
    showingPackage = pkg
    showingCategory = category
    val pill = PillView(windowContext, config.pills.getValue(category))
    params.width = pill.wideWidth()
    params.height = pill.dp(PillView.BODY)
    pill.setOnClickListener {
      context.startActivity(Intent().apply {
        setClassName(context, MOMENT_ACTIVITY)
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION)
        putExtra("pkg", pkg)
        putExtra("categoryId", showingCategory)
      })
      hide()
    }
    pill.setOnApplyWindowInsetsListener { _, insets ->
      position()
      insets
    }
    updatePosition(pill)
    manager.addView(pill, params)
    view = pill
    if (ValueAnimator.areAnimatorsEnabled()) {
      pill.alpha = 0f
      pill.scaleX = SMALL
      pill.scaleY = SMALL
      pill.animate().alpha(1f).scaleX(1f).scaleY(1f).setDuration(260).setInterpolator(IN)
    }
    pill.postDelayed(leave, config.pillFor)
  }

  fun refresh(config: GuardConfig?) {
    val pill = view ?: return
    val category = config?.watched?.get(showingPackage) ?: return hide()
    val data = config.pills[category] ?: return hide()
    showingCategory = category
    pill.update(data)
    // The new amount may be longer or shorter.
    params.width = pill.wideWidth()
    manager.updateViewLayout(pill, params)
  }

  fun hide() {
    val pill = view ?: return
    view = null
    pill.removeCallbacks(leave)
    pill.animate().cancel()
    manager.removeViewImmediate(pill)
  }

  fun position() {
    val pill = view ?: return
    val before = params.x to params.y
    updatePosition(pill)
    if (before != params.x to params.y) manager.updateViewLayout(pill, params)
  }

  @Suppress("DEPRECATION")
  private fun updatePosition(pill: PillView) {
    val metrics = if (Build.VERSION.SDK_INT >= 30) manager.currentWindowMetrics else null
    val width = metrics?.bounds?.width() ?: manager.defaultDisplay.width
    val insets = (metrics?.windowInsets ?: pill.rootWindowInsets)?.let {
      WindowInsetsCompat.toWindowInsetsCompat(it)
    }
    val status = insets?.getInsetsIgnoringVisibility(WindowInsetsCompat.Type.statusBars())?.top ?: pill.dp(24)
    val top = maxOf(status, insets?.displayCutout?.safeInsetTop ?: 0)
    val cutout = insets?.displayCutout?.boundingRects?.firstOrNull {
      it.top < top && it.left <= width / 2 && it.right >= width / 2
    }
    // Android draws the status bar over other apps' windows and takes the touches there, so stay below it.
    params.x = cutout?.let { it.centerX() - width / 2 } ?: 0
    params.y = top + pill.dp(4)
  }

  private val leave = Runnable {
    val pill = view ?: return@Runnable
    if (!ValueAnimator.areAnimatorsEnabled()) return@Runnable hide()
    pill.animate().alpha(0f).scaleX(SMALL).scaleY(SMALL).setDuration(200).setInterpolator(OUT).withEndAction { if (view === pill) hide() }
  }

  private companion object {
    const val SMALL = 0.92f
    val IN = PathInterpolator(0.2f, 0.9f, 0.25f, 1f)
    val OUT = PathInterpolator(0.4f, 0f, 1f, 1f)
  }
}
