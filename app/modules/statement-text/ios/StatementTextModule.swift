import ExpoModulesCore
import PDFKit

public class StatementTextModule: Module {
  public func definition() -> ModuleDefinition {
    Name("StatementText")
    AsyncFunction("read") { (uri: String, password: String) -> [String: Any] in
      let invalid = ["error": "invalid"]
      guard let url = URL(string: uri), url.isFileURL,
            let size = try? url.resourceValues(forKeys: [.fileSizeKey]).fileSize, size <= 12_000_000,
            let doc = PDFDocument(url: url), doc.pageCount <= 100 else { return invalid }
      if doc.isLocked && !doc.unlock(withPassword: password) { return ["error": "locked"] }
      guard (1...100).contains(doc.pageCount) else { return invalid }
      var pages = [[[String: Any]]]()
      var sizes = [[CGFloat]]()
      var remaining = 80_000
      for i in 0..<doc.pageCount {
        guard let page = doc.page(at: i) else { return invalid }
        var words = [[String: Any]]()
        let box = page.bounds(for: .cropBox)
        let top = box.maxY
        sizes.append([box.width, box.height])
        if let text = page.string {
          for part in text.split(whereSeparator: { $0.isWhitespace }) {
            remaining -= 1
            guard remaining >= 0, part.utf16.count <= 1024 else { return invalid }
            let range = NSRange(part.startIndex..<part.endIndex, in: text)
            guard let selection = page.selection(for: range) else { return invalid }
            let bounds = selection.bounds(for: page)
            words.append(["text": String(part), "x": bounds.minX - box.minX, "y": top - bounds.minY, "w": bounds.width])
          }
        }
        pages.append(words)
      }
      return ["pages": pages, "sizes": sizes]
    }
  }
}
