package com.spendiq.guard

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import android.os.Build
import android.util.TypedValue
import android.view.View
import android.widget.Button
import androidx.core.graphics.PathParser
import kotlin.math.roundToInt

internal class PillView(context: Context, private var data: Pill) : View(context) {
  private val density = resources.displayMetrics.density
  private val backgroundPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.BLACK }
  private val stroke = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    style = Paint.Style.STROKE
    strokeJoin = Paint.Join.ROUND
    strokeCap = Paint.Cap.ROUND
  }
  private val text = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    color = Color.WHITE
    typeface = if (Build.VERSION.SDK_INT >= 28) Typeface.create(Typeface.DEFAULT, 600, false)
    else Typeface.create("sans-serif-medium", Typeface.NORMAL)
    textSize = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, 14f, resources.displayMetrics)
  }
  private var icon = iconPath(data.icon)
  private val tone get() = when (data.tone) {
    "over" -> 0xffff6257
    "low" -> 0xfff0b45c
    else -> 0xff5fd99c
  }.toInt()
  var progress = 0f

  init {
    contentDescription = data.label
    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_YES
    isFocusable = true
  }

  override fun getAccessibilityClassName(): CharSequence = Button::class.java.name

  fun dp(value: Int) = (value * density).roundToInt()

  /** Just wide enough for the icon and the text, so it covers as little of the app below as it can. */
  fun wideWidth() = dp(TEXT_AT + 17) + text.measureText(data.text).roundToInt()

  fun update(next: Pill) {
    data = next
    icon = iconPath(next.icon)
    contentDescription = next.label
    invalidate()
  }

  override fun onDraw(canvas: Canvas) {
    val radius = height / 2f
    val center = width / 2f
    canvas.drawRoundRect(0f, 0f, width.toFloat(), height.toFloat(), radius, radius, backgroundPaint)
    val alpha = ((1f - progress * 4f).coerceAtLeast(0f) * 255).roundToInt()
    if (alpha > 0) {
      stroke.color = tone
      stroke.alpha = alpha
      stroke.strokeWidth = 2f
      canvas.save()
      canvas.translate(dp(14).toFloat(), radius - dp(10))
      canvas.scale(dp(20) / 24f, dp(20) / 24f)
      canvas.drawPath(icon, stroke)
      canvas.restore()

      // Only the amount carries the colour. The words beside it stay quiet.
      var x = dp(TEXT_AT).toFloat()
      val amount = AMOUNT.find(data.text)?.range ?: IntRange.EMPTY
      for ((part, colour) in listOf(data.text.take(maxOf(amount.first, 0)) to QUIET, data.text.slice(amount) to tone, data.text.drop(amount.last + 1) to QUIET)) {
        text.color = colour
        text.alpha = alpha
        canvas.drawText(part, x, radius - (text.ascent() + text.descent()) / 2, text)
        x += text.measureText(part)
      }
    }

    if (progress > 0.65f) {
      val opacity = (255 * (progress - 0.65f) / 0.35f).roundToInt().coerceIn(0, 255)
      stroke.strokeWidth = 3f * density
      val r = 14.5f * density
      stroke.color = 0xff333936.toInt()
      stroke.alpha = opacity
      canvas.drawCircle(center, radius, r, stroke)
      stroke.color = tone
      stroke.alpha = opacity
      canvas.drawArc(center - r, radius - r, center + r, radius + r, -90f, 360 * data.fraction, false, stroke)
    }
  }

  companion object {
    /** Height, in dp. */
    const val BODY = 48
    private const val TEXT_AT = 42
    private const val QUIET = 0xfff3f5f4.toInt()
  }
}

internal val AMOUNT = Regex("₹[\\d,.]+")

/** Drawn on a 24 by 24 grid. */
internal fun iconPath(name: String) = PathParser.createPathFromPathData(when (name) {
  "food" -> "M4 3V8Q4 11 7 11Q10 11 10 8V3M7 3V21M19 21V3Q14 5 15 13H19"
  "groceries" -> "M2 11H22M4 11L6 20H18L20 11M5 11L9 4M19 11L15 4M5 16H19M9 11L10 20M15 11L14 20"
  "shopping" -> "M5 7H19L21 21H3ZM9 10V6A3 3 0 0 1 15 6V10"
  "travel" -> "M6 3H18Q20 3 20 5V17Q20 19 18 19H6Q4 19 4 17V5Q4 3 6 3ZM4 11H20M12 3V11M8 19L6 22M16 19L18 22M8 15h.01M16 15h.01"
  "bills" -> "M5 3H19V21L15 18L12 21L9 18L5 21ZM9 8H15M9 12H14"
  else -> "M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12ZM18 12A6 6 0 1 1 6 12A6 6 0 1 1 18 12ZM14 12A2 2 0 1 1 10 12A2 2 0 1 1 14 12Z"
})
