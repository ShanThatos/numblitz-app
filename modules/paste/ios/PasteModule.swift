import ExpoModulesCore

public class PasteModule: Module {
  public func definition() -> ModuleDefinition {
    Name("NumblitzPaste")

    View(PasteBox.self) {
      Events("onPicture")
    }
  }
}

/// Lets the text box inside it take pictures too, which React Native's own can't: iOS then doesn't even
/// offer to paste. Text is pasted as always.
class PasteBox: ExpoView, UITextPasteDelegate {
  let onPicture = EventDispatcher()
  private weak var textView: UITextView?

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    let center = NotificationCenter.default
    center.addObserver(
      self, selector: #selector(didBegin), name: UITextView.textDidBeginEditingNotification, object: nil)
    center.addObserver(
      self, selector: #selector(didEnd), name: UITextView.textDidEndEditingNotification, object: nil)
  }

  @objc private func didBegin(_ notification: Notification) {
    guard let textView = notification.object as? UITextView, textView.isDescendant(of: self) else { return }
    let accepted = UIPasteConfiguration(forAccepting: NSString.self)
    accepted.addTypeIdentifiers(forAccepting: UIImage.self)
    textView.pasteConfiguration = accepted
    textView.pasteDelegate = self
    self.textView = textView
  }

  /// React Native uses a text box again elsewhere, where it must be an ordinary one.
  @objc private func didEnd(_ notification: Notification) {
    guard let textView, notification.object as? UITextView === textView else { return }
    textView.pasteConfiguration = UIPasteConfiguration(forAccepting: NSString.self)
    textView.pasteDelegate = nil
    self.textView = nil
  }

  func textPasteConfigurationSupporting(
    _ textPasteConfigurationSupporting: UITextPasteConfigurationSupporting, transform item: UITextPasteItem
  ) {
    let provider = item.itemProvider
    // A picture copied from a website comes with its address, which nobody wants to paste.
    let pictures = UIImage.readableTypeIdentifiersForItemProvider
    guard let type = provider.registeredTypeIdentifiers.first(where: pictures.contains) else {
      item.setDefaultResult()
      return
    }
    item.setNoResult()
    provider.loadFileRepresentation(forTypeIdentifier: type) { [weak self] file, _ in
      // iOS deletes its file right after this.
      var copy: URL?
      if let file {
        let place = FileManager.default.temporaryDirectory
          .appendingPathComponent(UUID().uuidString)
          .appendingPathExtension(file.pathExtension)
        if (try? FileManager.default.copyItem(at: file, to: place)) != nil { copy = place }
      }
      DispatchQueue.main.async {
        self?.onPicture(["uri": copy?.absoluteString as Any])
      }
    }
  }
}
