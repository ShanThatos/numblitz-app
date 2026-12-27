import { NativeModule, requireOptionalNativeModule } from "expo";

type Sale =
  | { state: "bought"; transaction: string }
  // A parent still has to say yes on their own device.
  | { state: "pending" | "canceled" };

declare class StoreModule extends NativeModule<{
  onPurchase: (event: { transaction: string }) => void;
}> {
  getProduct(id: string): Promise<{ price: string; country: string } | null>;
  buy(id: string, account: string): Promise<Sale>;
  getUnfinished(): Promise<string[]>;
  restore(): Promise<string[] | null>;
  finish(transaction: string): Promise<void>;
  manage(): Promise<void>;
}

/** Null on the website, and in iPhone apps from before the App Store sold anything. */
export const store = requireOptionalNativeModule<StoreModule>("NumblitzStore");
