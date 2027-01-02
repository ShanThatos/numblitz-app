import { Platform } from "react-native";

/**
 * The iPhone's own bar can't have a page without a tab, so there the account
 * opens over the sections.
 */
export const ACCOUNT =
  Platform.OS === "web" ? ("/profile" as const) : ("/profile/account" as const);
