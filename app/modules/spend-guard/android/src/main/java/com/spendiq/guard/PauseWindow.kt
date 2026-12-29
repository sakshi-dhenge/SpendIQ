package com.spendiq.guard

import android.animation.ValueAnimator
import android.content.Context
import android.content.Intent
import android.graphics.PixelFormat
import android.os.Build
import android.view.Gravity
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.view.WindowManager.LayoutParams
import android.view.accessibility.AccessibilityManager
import android.view.animation.LinearInterpolator
import android.view.animation.PathInterpolator
import android.widget.TextView
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.doOnPreDraw

/**
 * Five seconds at the shop's door, for someone who asked for them: how far over, what else the money is for, and one way out.
 * It asks nothing. Left alone it goes by itself, and a tap beside it lets them straight in.
 */
internal class PauseWindow(private val context: Context) {
  companion object {
    private const val STAYS_MS = 5_000
    /** Android drops a touch meant for the app below when the window over it is any less see-through than this. */
    private const val LETS_TOUCHES_BY = 0.8f
    private val IN = PathInterpolator(0.2f, 0.9f, 0.25f, 1f)
    private val OUT = PathInterpolator(0.4f, 0f, 1f, 1f)
  }

  private val windowContext = context.overlayContext()
  private val manager = requireNotNull(windowContext.getSystemService(WindowManager::class.java))
  private var view: View? = null
  private val end = Runnable(::close)
  private val params = LayoutParams(
    LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT, LayoutParams.TYPE_APPLICATION_OVERLAY,
    // Not focusable, so Back still belongs to the app below.
    LayoutParams.FLAG_NOT_FOCUSABLE or LayoutParams.FLAG_LAYOUT_IN_SCREEN or LayoutParams.FLAG_HARDWARE_ACCELERATED,
    PixelFormat.TRANSLUCENT
  ).apply {
    gravity = Gravity.TOP
    if (Build.VERSION.SDK_INT >= 28) layoutInDisplayCutoutMode = LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
    if (Build.VERSION.SDK_INT >= 30) setFitInsetsTypes(0)
  }

  /** False when there is no amount to lead with, so a banner says it instead. */
  fun show(nudge: Nudge): Boolean {
    val amount = AMOUNT.find(nudge.title) ?: return false
    hide()
    val root = LayoutInflater.from(windowContext).inflate(R.layout.budget_pause, null)
    root.findViewById<TextView>(R.id.pause_amount).text = amount.value
    root.findViewById<TextView>(R.id.pause_what).text = nudge.title.substring(amount.range.last + 1).trim()
    root.findViewById<TextView>(R.id.pause_days).text = nudge.days
    root.findViewById<TextView>(R.id.pause_line).text = nudge.pause
    root.findViewById<View>(R.id.pause_veil).setOnClickListener { close() }
    root.findViewById<View>(R.id.pause_leave).setOnClickListener {
      context.startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      close()
    }
    val card = root.findViewById<View>(R.id.pause_card)
    card.clipToOutline = true
    (card.layoutParams as ViewGroup.MarginLayoutParams).topMargin = below(root)
    manager.addView(root, params)
    view = root
    val stays = stays()
    root.postDelayed(end, stays)
    if (ValueAnimator.areAnimatorsEnabled()) enter(root, card, stays)
    return true
  }

  private fun enter(root: View, card: View, stays: Long) {
    val veil = root.findViewById<View>(R.id.pause_veil)
    val time = root.findViewById<View>(R.id.pause_time)
    veil.alpha = 0f
    // It has a height only now, and hasn't been seen yet.
    card.doOnPreDraw {
      card.translationY = -(card.top + card.height).toFloat()
      card.animate().translationY(0f).setDuration(460).setInterpolator(IN)
      veil.animate().alpha(1f).setDuration(220)
      time.pivotX = 0f
      time.animate().scaleX(0f).setDuration(stays).setInterpolator(LinearInterpolator())
    }
  }

  /** Goes the way it came. The app below can be touched from the first moment. */
  private fun close() {
    val root = view ?: return
    if (!ValueAnimator.areAnimatorsEnabled()) return hide()
    view = null
    root.removeCallbacks(end)
    params.flags = params.flags or LayoutParams.FLAG_NOT_TOUCHABLE
    params.alpha = LETS_TOUCHES_BY
    manager.updateViewLayout(root, params)
    // For the next time it is shown.
    params.flags = params.flags and LayoutParams.FLAG_NOT_TOUCHABLE.inv()
    params.alpha = 1f
    val card = root.findViewById<View>(R.id.pause_card)
    card.animate().translationY(-(card.top + card.height).toFloat()).setDuration(240).setInterpolator(OUT)
    root.animate().alpha(0f).setDuration(240).withEndAction { manager.removeViewImmediate(root) }
  }

  fun hide() {
    val root = view ?: return
    view = null
    root.removeCallbacks(end)
    manager.removeViewImmediate(root)
  }

  /** Some people need longer to read, and the phone knows how much longer they asked for. */
  private fun stays(): Long {
    val reading = context.getSystemService(AccessibilityManager::class.java)
    if (Build.VERSION.SDK_INT < 29 || reading == null) return STAYS_MS.toLong()
    return reading.getRecommendedTimeoutMillis(
      STAYS_MS, AccessibilityManager.FLAG_CONTENT_TEXT or AccessibilityManager.FLAG_CONTENT_CONTROLS
    ).toLong()
  }

  /** Clear of the camera and the amount beside it. */
  private fun below(root: View): Int {
    val density = context.resources.displayMetrics.density
    val top = if (Build.VERSION.SDK_INT < 30) 24 * density else {
      val insets = WindowInsetsCompat.toWindowInsetsCompat(manager.currentWindowMetrics.windowInsets, root)
      insets.getInsetsIgnoringVisibility(WindowInsetsCompat.Type.statusBars() or WindowInsetsCompat.Type.displayCutout()).top.toFloat()
    }
    return (top + 8 * density).toInt()
  }
}
