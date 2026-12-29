package com.spendiq.statement

import android.net.Uri
import com.tom_roush.pdfbox.android.PDFBoxResourceLoader
import com.tom_roush.pdfbox.pdmodel.PDDocument
import com.tom_roush.pdfbox.pdmodel.encryption.InvalidPasswordException
import com.tom_roush.pdfbox.text.PDFTextStripper
import com.tom_roush.pdfbox.text.TextPosition
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.Writer

class StatementTextModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("StatementText")
    AsyncFunction("read") { uri: String, password: String ->
      try {
        val context = requireNotNull(appContext.reactContext)
        val file = File(requireNotNull(Uri.parse(uri).path)).canonicalFile
        require(file.path.startsWith(context.cacheDir.canonicalPath + File.separator))
        require(file.length() in 1L..12_000_000L)
        PDFBoxResourceLoader.init(context.applicationContext)
        PDDocument.load(file, password).use { doc ->
          require(doc.numberOfPages in 1..100)
          val reader = Words(doc.numberOfPages)
          reader.writeText(doc, object : Writer() {
            override fun write(buf: CharArray, off: Int, len: Int) {}
            override fun flush() {}
            override fun close() {}
          })
          val sizes = doc.pages.map { page ->
            val box = page.cropBox
            if (page.rotation % 180 == 0) listOf(box.width, box.height) else listOf(box.height, box.width)
          }
          mapOf("pages" to reader.pages, "sizes" to sizes)
        }
      } catch (_: InvalidPasswordException) {
        mapOf("error" to "locked")
      } catch (_: Exception) {
        // Parser exceptions can contain fragments of the document.
        mapOf("error" to "invalid")
      }
    }
  }
}

private class Words(count: Int) : PDFTextStripper() {
  val pages = List(count) { mutableListOf<Map<String, Any>>() }
  private var remaining = 80_000

  init { setSortByPosition(true) }

  override fun writeString(text: String, positions: MutableList<TextPosition>) {
    if (positions.isEmpty() || text.isBlank()) return
    require(--remaining >= 0 && text.length <= 1024)
    val first = positions.first()
    val last = positions.last()
    pages[currentPageNo - 1].add(mapOf(
      "text" to text.trim(), "x" to first.xDirAdj, "y" to first.yDirAdj,
      "w" to (last.xDirAdj + last.widthDirAdj - first.xDirAdj)
    ))
  }
}
