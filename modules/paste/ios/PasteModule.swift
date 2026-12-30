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
class PasteBox: ExpoView {
  let onPicture = EventDispatcher()

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    _ = PasteBox.teachTextViews
  }

  /// Changes the two methods of React Native's text box once, for as long as the app runs. Outside of a
  /// `PasteBox` they do what they always did. Apple's own way, a paste configuration, isn't enough: with
  /// only a picture copied, iOS 26 still didn't offer to paste.
  private static let teachTextViews: Void = {
    typealias CanPerform = @convention(c) (UITextView, Selector, Selector, Any?) -> Bool
    typealias Paste = @convention(c) (UITextView, Selector, Any?) -> Void
    let canPerformName = #selector(UIResponder.canPerformAction(_:withSender:))
    let pasteName = #selector(UIResponderStandardEditActions.paste(_:))
    guard let textView = NSClassFromString("RCTUITextView"),
      let canPerform = class_getInstanceMethod(textView, canPerformName),
      let paste = class_getInstanceMethod(textView, pasteName)
    else { return }

    let oldCanPerform = unsafeBitCast(method_getImplementation(canPerform), to: CanPerform.self)
    let newCanPerform: @convention(block) (UITextView, Selector, Any?) -> Bool = { view, action, sender in
      if oldCanPerform(view, canPerformName, action, sender) { return true }
      // This only asks whether there is a picture, so iOS doesn't ask the person for permission.
      return action == pasteName && PasteBox.around(view) != nil && UIPasteboard.general.hasImages
    }
    let oldPaste = unsafeBitCast(method_getImplementation(paste), to: Paste.self)
    let newPaste: @convention(block) (UITextView, Any?) -> Void = { view, sender in
      if let box = PasteBox.around(view), UIPasteboard.general.hasImages, box.takePicture() { return }
      oldPaste(view, pasteName, sender)
    }
    class_replaceMethod(
      textView, canPerformName, imp_implementationWithBlock(newCanPerform), method_getTypeEncoding(canPerform))
    class_replaceMethod(
      textView, pasteName, imp_implementationWithBlock(newPaste), method_getTypeEncoding(paste))
  }()

  private static func around(_ view: UIView) -> PasteBox? {
    var parent = view.superview
    while let here = parent {
      if let box = here as? PasteBox { return box }
      parent = here.superview
    }
    return nil
  }

  /// Says whether there was a picture. One that was copied from a website comes with its address, which
  /// nobody wants to paste.
  private func takePicture() -> Bool {
    let types = UIImage.readableTypeIdentifiersForItemProvider
    for provider in UIPasteboard.general.itemProviders {
      guard let type = provider.registeredTypeIdentifiers.first(where: { types.contains($0) }) else { continue }
      provider.loadFileRepresentation(forTypeIdentifier: type) { [weak self] file, _ in
        // iOS deletes its file right after this.
        var copy: URL?
        if let file {
          let place = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString)
            .appendingPathExtension(file.pathExtension)
          if (try? FileManager.default.copyItem(at: file, to: place)) != nil { copy = place }
        }
        let uri: Any = copy?.absoluteString ?? NSNull()
        DispatchQueue.main.async {
          self?.onPicture(["uri": uri])
        }
      }
      return true
    }
    return false
  }
}
