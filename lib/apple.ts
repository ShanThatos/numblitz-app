import { supabase } from "~/lib/clients";
import * as AppleAuthentication from "expo-apple-authentication";

import type { User } from "@supabase/auth-js";

export const isCanceled = (error: unknown) =>
  (error as { code?: string } | null)?.code === "ERR_REQUEST_CANCELED";

/**
 * Reads the list of providers, not `identities`: Supabase leaves Apple out of
 * `identities` right after it joins Apple to a Google account with the same email.
 */
export const usesApple = (user?: User) =>
  user?.app_metadata.providers?.includes("apple") ?? false;

export const disconnectApple = async (): Promise<
  "disconnected" | "canceled" | "failed"
> => {
  try {
    const { authorizationCode } = await AppleAuthentication.signInAsync();
    const { data } = await supabase.auth.getSession();
    const stop = new AbortController();
    const timer = setTimeout(() => {
      stop.abort();
    }, 20_000);
    const answer = await fetch(
      `${process.env.EXPO_PUBLIC_SUPABASE_API_URL ?? ""}/functions/v1/disconnect-apple`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${data.session?.access_token ?? ""}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ code: authorizationCode }),
        signal: stop.signal,
      },
    ).finally(() => {
      clearTimeout(timer);
    });
    if (!answer.ok) throw new Error(`HTTP ${answer.status.toString()}`);
    return "disconnected";
  } catch (error) {
    if (isCanceled(error)) return "canceled";
    console.error(error);
    return "failed";
  }
};
