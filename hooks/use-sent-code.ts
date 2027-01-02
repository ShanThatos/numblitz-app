import { useState } from "react";
import { readJson } from "~/lib/check";
import { Platform } from "react-native";
import * as z from "zod/mini";

const KEY = "sent-code";
const KEEP_FOR_MS = 15 * 60_000;

export interface SentCode<To> {
  id: string;
  to: To;
}

const read = <To>(page: string, to: z.ZodMiniType<To>): SentCode<To> | null => {
  if (Platform.OS !== "web" || typeof window === "undefined") return null;
  try {
    const kept = readJson(
      z.object({ id: z.string(), to, at: z.number() }),
      sessionStorage.getItem(`${KEY}-${page}`),
    );
    return kept && Date.now() - kept.at < KEEP_FOR_MS ? kept : null;
  } catch {
    return null;
  }
};

export const ToEmail = z.object({ email: z.string() });

const write = (page: string, sent: SentCode<unknown> | null) => {
  if (Platform.OS !== "web") return;
  try {
    const key = `${KEY}-${page}`;
    if (sent)
      sessionStorage.setItem(key, JSON.stringify({ ...sent, at: Date.now() }));
    else sessionStorage.removeItem(key);
  } catch {
    // The page works without it.
  }
};

/**
 * Phones often load a page again after its reader looked at their email, so the
 * browser tab keeps the code.
 */
export default function useSentCode<To>(page: string, to: z.ZodMiniType<To>) {
  const [sent, setSent] = useState(() => read(page, to));
  const change = (next: SentCode<To> | null) => {
    write(page, next);
    setSent(next);
  };
  const forget = () => {
    write(page, null);
  };
  return { sent, setSent: change, forget };
}
