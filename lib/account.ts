import { Platform } from "react-native";

/**
 * Where the account page is. On the website it is one of the sections, under their bar. The iPhone's own
 * bar can't have a page without a tab, so there it opens over them.
 */
export const ACCOUNT =
  Platform.OS === "web" ? ("/profile" as const) : ("/profile/account" as const);
