import { useCallback, useState } from "react";
import { Platform } from "react-native";

const KEY = "sent-code";
/** As long as the server takes the code. */
const KEEP_FOR_MS = 15 * 60_000;

export interface SentCode<To> {
  /** Of the code. */
  id: string;
  /** What was filled in to get it. */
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
 * The code that we emailed last. Phones often load a page again after its reader looked
 * at their email, so on the website the browser tab keeps it until it is too old.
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
  /** Once the code is used. The page stays as it is, because it leads on by itself. */
  const forget = useCallback(() => {
    write(page, null);
  }, [page]);
  return { sent, setSent: change, forget };
}
