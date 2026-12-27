import StoreKitTest
import XCTest

/// Buys the membership in Apple's pretend store, where no money moves and nothing reaches Apple.
/// `scripts/ios/backend.js` stands in for our server, and believes every purchase it is told about.
final class StoreTests: XCTestCase {
  private let app = XCUIApplication()

  private func text(_ words: String) -> XCUIElement {
    app.descendants(matching: .any)
      .matching(NSPredicate(format: "label CONTAINS %@", words)).firstMatch
  }

  private func expect(_ element: XCUIElement, _ what: String) {
    let isThere = element.waitForExistence(timeout: 40)
    keep(what)
    XCTAssert(isThere, "\(what): not found. The screen says:\n\(app.debugDescription)")
  }

  private func keep(_ name: String) {
    let picture = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
    picture.name = name
    picture.lifetime = .keepAlways
    add(picture)
  }

  private func openMembership() {
    app.open(URL(string: "numblitz://membership")!)
  }

  func testMembership() throws {
    continueAfterFailure = false
    let store = try SKTestSession(configurationFileNamed: "Membership")
    store.resetToDefaultState()
    store.clearTransactions()
    store.disableDialogs = true

    app.launch()
    openMembership()
    expect(text("$12.99"), "price while signed out")

    text("Continue with Google").tap()
    let question = XCUIApplication(bundleIdentifier: "com.apple.springboard").buttons["Continue"]
    XCTAssert(question.waitForExistence(timeout: 30))
    question.tap()
    // The first sign-in asks for the student's name.
    if text("Not now").waitForExistence(timeout: 15) { text("Not now").tap() }
    if !text("Join for").waitForExistence(timeout: 10) { openMembership() }

    expect(text("Join for $12.99 a month"), "button to join")
    expect(text("You can also join at numblitz.app"), "website for buyers in the US")
    text("Restore a purchase").tap()
    expect(text("Apple found no membership"), "nothing to restore")

    // Someone else has to approve it, on their own device.
    store.askToBuyEnabled = true
    text("Join for").tap()
    expect(text("a parent has to approve it"), "waiting for a parent")
    let asked = try XCTUnwrap(store.allTransactions().first)
    try store.approveAskToBuyTransaction(identifier: asked.identifier)
    expect(text("You’re a member"), "member after a parent approved")
    let bought = try XCTUnwrap(store.allTransactions().first)
    XCTAssertEqual(bought.appAccountToken?.uuidString, "00000000-0000-4000-8000-000000000001")

    expect(text("Change or cancel"), "button to cancel")
    text("Change or cancel").tap()
    sleep(5)
    keep("Apple's page to cancel")

    // The usual way: Apple takes the payment at once.
    let isForgotten = expectation(description: "our server forgot the purchase")
    URLSession.shared.dataTask(with: URL(string: "http://localhost:4010/test/forget-purchase")!) { _, _, error in
      XCTAssertNil(error)
      isForgotten.fulfill()
    }.resume()
    wait(for: [isForgotten], timeout: 20)
    store.clearTransactions()
    store.askToBuyEnabled = false
    app.terminate()
    app.launch()
    openMembership()
    expect(text("Join for"), "button to join again")
    text("Join for").tap()
    expect(text("You’re a member"), "member at once")
    XCTAssertEqual(store.allTransactions().count, 1)
  }
}
