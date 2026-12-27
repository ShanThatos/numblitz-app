import ExpoModulesCore
import StoreKit

/// Apple's store, for the one thing the app sells. It believes nothing about who is a member: it gives
/// the numbers of purchases, and our server asks Apple about them.
public class StoreModule: Module {
  private var listener: Task<Void, Never>?

  public func definition() -> ModuleDefinition {
    Name("NumblitzStore")

    // A purchase that didn't come from `buy`, such as one that a parent approved later.
    Events("onPurchase")

    // From the start, as Apple asks. What nobody hears stays in `getUnfinished`.
    OnCreate {
      self.listener = Task { [weak self] in
        for await case .verified(let transaction) in Transaction.updates {
          self?.sendEvent("onPurchase", ["transaction": String(transaction.id)])
        }
      }
    }

    OnDestroy {
      self.listener?.cancel()
    }

    // Null when Apple doesn't sell it here or now.
    AsyncFunction("getProduct") { (id: String) async throws -> [String: String]? in
      guard let product = try await Product.products(for: [id]).first else { return nil }
      return [
        "price": product.displayPrice,
        "country": await Storefront.current?.countryCode ?? "",
      ]
    }

    // Apple keeps `account` with the purchase, so that our server knows whose it is.
    AsyncFunction("buy") { (id: String, account: String) async throws -> [String: String] in
      guard let token = UUID(uuidString: account) else { throw StoreException("no account") }
      guard let product = try await Product.products(for: [id]).first else {
        throw StoreException("no product")
      }
      switch try await self.purchase(product, token) {
      case .success(.verified(let transaction)):
        return ["state": "bought", "transaction": String(transaction.id)]
      case .success(.unverified):
        throw StoreException("Apple's signature is wrong")
      case .pending:
        return ["state": "pending"]
      default:
        return ["state": "canceled"]
      }
    }

    // Purchases that our server hasn't heard of yet, as far as this device knows.
    AsyncFunction("getUnfinished") { () async -> [String] in
      var ids: [String] = []
      for await case .verified(let transaction) in Transaction.unfinished {
        ids.append(String(transaction.id))
      }
      return ids
    }

    // Everything that Apple Account has paid for. Apple asks for its password only if this device
    // knows of nothing. Null if nobody enters it.
    AsyncFunction("restore") { () async throws -> [String]? in
      let known = await self.getPaid()
      if !known.isEmpty { return known }
      do {
        try await AppStore.sync()
      } catch StoreKitError.userCancelled {
        return nil
      }
      return await self.getPaid()
    }

    // Until then Apple gives us the purchase again each time the app starts.
    AsyncFunction("finish") { (id: String) async in
      for await case .verified(let transaction) in Transaction.unfinished
      where String(transaction.id) == id {
        await transaction.finish()
      }
    }

    // Apple's own page to change or cancel.
    AsyncFunction("manage") { () async throws in
      try await self.openManager()
    }
  }

  private func getPaid() async -> [String] {
    var ids: [String] = []
    for await case .verified(let transaction) in Transaction.currentEntitlements {
      ids.append(String(transaction.id))
    }
    return ids
  }

  @MainActor
  private func purchase(_ product: Product, _ token: UUID) async throws -> Product.PurchaseResult {
    let options: Set<Product.PurchaseOption> = [.appAccountToken(token)]
    if #available(iOS 18.2, *), let page = appContext?.utilities?.currentViewController() {
      return try await product.purchase(confirmIn: page, options: options)
    }
    return try await product.purchase(options: options)
  }

  @MainActor
  private func openManager() async throws {
    guard let scene = appContext?.utilities?.currentViewController()?.view.window?.windowScene else {
      throw StoreException("no window")
    }
    try await AppStore.showManageSubscriptions(in: scene)
  }
}

internal final class StoreException: GenericException<String> {
  override var reason: String { "The App Store didn't answer: \(param)" }
}
