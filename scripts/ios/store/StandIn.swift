import SwiftUI

/// Xcode wants an app beside its tests. The real one, built earlier, takes this one's place.
@main
struct StandIn: App {
  var body: some Scene {
    WindowGroup { Text("The real app isn’t here") }
  }
}
