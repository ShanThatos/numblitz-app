import { supabase } from "~/lib/clients";
import * as AppleAuthentication from "expo-apple-authentication";

import type { User } from "@supabase/supabase-js";

export const isCanceled = (error: unknown) =>
  (error as { code?: string } | null)?.code === "ERR_REQUEST_CANCELED";

/**
 * Reads the list of providers, not `identities`: Supabase leaves Apple out of
 * `identities` right after it joins Apple to a Google account with the same email.
 */
export const usesApple = (user?: User) =>
  user?.app_metadata.providers?.includes("apple") ?? false;

/**
 * Has Apple confirm the person, then ends their link to NumBlitz, so that Apple
 * treats their next account as new. Only "canceled" is the person's own choice.
 */
export const disconnectApple = async (): Promise<
  "disconnected" | "canceled" | "failed"
> => {
  try {
    const { authorizationCode } = await AppleAuthentication.signInAsync();
    const answer = await supabase.functions.invoke<object>("disconnect-apple", {
      body: { code: authorizationCode },
      timeout: 20_000,
    });
    if (answer.error) throw answer.error;
    return "disconnected";
  } catch (error) {
    if (isCanceled(error)) return "canceled";
    console.error(error);
    return "failed";
  }
};
