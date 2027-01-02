import { useCallback, useState } from "react";
import { Platform } from "react-native";

const KEY = "sent-code";
const KEEP_FOR_MS = 15 * 60_000;

export interface SentCode<To> {
  id: string;
  to: To;
}

const read = <To>(page: string): SentCode<To> | null => {
  if (Platform.OS !== "web" || typeof window === "undefined") return null;
  try {
    const { at, ...kept } = JSON.parse(
      sessionStorage.getItem(`${KEY}-${page}`) ?? "",
    ) as SentCode<To> & { at: number };
    return Date.now() - at < KEEP_FOR_MS ? kept : null;
  } catch {
    return null;
  }
};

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
export default function useSentCode<To>(page: string) {
  const [sent, setSent] = useState(() => read<To>(page));
  const change = useCallback(
    (next: SentCode<To> | null) => {
      write(page, next);
      setSent(next);
    },
    [page],
  );
  const forget = useCallback(() => {
    write(page, null);
  }, [page]);
  return { sent, setSent: change, forget };
}
