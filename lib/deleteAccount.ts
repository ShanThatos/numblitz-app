import { disconnectApple, usesApple } from "~/lib/apple";
import { supabase } from "~/lib/clients";
import { Platform } from "react-native";

import type { User } from "@supabase/supabase-js";

export const asksApple = (user?: User) =>
  Platform.OS === "ios" && usesApple(user);

export type NotDeleted = "failed" | "not-confirmed" | "needs-code";

/** What to say after it. "needs-code" leads to the page for the code instead. */
export const NOT_DELETED: Record<NotDeleted, string> = {
  failed: "It was not deleted. Check your internet connection and try again.",
  "not-confirmed":
    "Nothing was deleted. You can still delete your account without Apple, but Apple will keep NumBlitz in your list of apps.",
  "needs-code": "It was not deleted. A parent has to enter a new code.",
};

/** Deletes the account that is signed in, and signs out. Null if it worked. */
export const deleteAccount = async (
  user: User | undefined,
  /** Someone who can't or won't confirm with Apple can still delete. */
  { withoutApple }: { withoutApple: boolean },
): Promise<NotDeleted | null> => {
  if (
    asksApple(user) &&
    !withoutApple &&
    (await disconnectApple()) === "canceled"
  )
    return "not-confirmed";
  const { error } = await supabase.rpc("delete_user");
  if (error) {
    if (error.code === "PT403") return "needs-code";
    console.error(error);
    return "failed";
  }
  await supabase.auth.signOut({ scope: "local" });
  return null;
};
