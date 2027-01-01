import ExpoModulesCore
import UIKit
import UniformTypeIdentifiers

public final class FoldClipboardModule: Module {
  public func definition() -> ModuleDefinition {
    Name("FoldClipboard")

    AsyncFunction("write") { (value: String) -> Bool in
      guard !value.isEmpty else { return false }
      UIPasteboard.general.setItems(
        [[UTType.utf8PlainText.identifier: value]],
        options: [.localOnly: true, .expirationDate: Date().addingTimeInterval(30)]
      )
      return true
    }.runOnQueue(.main)
  }
}
