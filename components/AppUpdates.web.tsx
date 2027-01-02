import { PropsWithChildren, useEffect } from "react";
import { queryClient } from "~/lib/clients";
import { trickNameIn } from "~/lib/site/pageHead";
import { usePathname } from "expo-router";

const KEY = "last-reload";
const CHECK_EVERY_MS = 60_000;
/** Later than this, loading the page again would surprise someone who is reading. */
const FRESH_FOR_MS = 5000;
/** Any page has the same code. This one is quick, because it needs no data. */
const ANY_PAGE = "/support";
/** Pages that only show things. Loading any other again could lose something. */
const SECTIONS = ["/", "/tests", "/tournament", "/progress"];
const TOUCHES = ["pointerdown", "keydown", "wheel"];

const canReload = (page: string) =>
  SECTIONS.includes(page) || (!!trickNameIn(page) && !page.endsWith("/quiz"));

/** The code of the newest version that this tab didn't start with, or "". */
let newCode = "";
let checkedAt = 0;
let lastCheck = Promise.resolve();

// The browser may show its own old copy when it opens a closed tab again.
// Everyone else just got the page from the server.
const isFromBrowser = () => {
  const [entry] = performance.getEntriesByType(
    "navigation",
  ) as PerformanceNavigationTiming[];
  return (entry as typeof entry | undefined)?.transferSize === 0;
};

const look = async () => {
  // "no-store" also skips the copies that Expo's servers keep for a minute.
  const response = await fetch(ANY_PAGE, { cache: "no-store" });
  if (!response.ok) return;
  // Every file has its own name, which changes with what is in it.
  const files = (await response.text()).match(/\/_expo\/static\/[^"]+/g) ?? [];
  newCode = [...new Set(files)]
    .filter(
      (file) => !document.querySelector(`[src="${file}"],[href="${file}"]`),
    )
    .join(" ");
};

const check = () => {
  if (!newCode && Date.now() - checkedAt >= CHECK_EVERY_MS) {
    checkedAt = Date.now();
    lastCheck = look();
  }
  return lastCheck;
};

const reload = () => {
  // Once for each version: if it didn't help, trying again would never end.
  try {
    if (sessionStorage.getItem(KEY) === newCode) return;
    sessionStorage.setItem(KEY, newCode);
  } catch {
    return;
  }
  window.location.reload();
};

/**
 * An open tab keeps the code it started with, however often people move between
 * pages. This loads the page again when the website has a new version, right
 * after they come to a page or back to the tab, and before the first touch.
 * Otherwise it waits for the next such moment. `AppUpdates.tsx` does the same
 * for the iPhone app.
 */
export function AppUpdates({ children }: PropsWithChildren) {
  const page = usePathname();

  useEffect(() => {
    let arrivedAt = 0;
    const touch = () => {
      arrivedAt = 0;
    };
    const arrive = async (pages: (page: string) => boolean) => {
      arrivedAt = Date.now();
      // Without internet there is nothing to do: the next time is soon enough.
      await check().catch(() => undefined);
      if (
        newCode &&
        pages(page) &&
        // The router changes the address a moment after the page.
        window.location.pathname === page &&
        Date.now() - arrivedAt < FRESH_FOR_MS &&
        !queryClient.isMutating()
      )
        reload();
    };
    const comeBack = () => {
      // Someone may be in the middle of a trick's explanation.
      if (document.visibilityState === "visible")
        void arrive((page) => SECTIONS.includes(page));
    };
    const showAgain = ({ persisted }: PageTransitionEvent) => {
      if (persisted) comeBack();
    };

    if (!checkedAt && !isFromBrowser()) checkedAt = Date.now();
    const timer = setTimeout(() => void arrive(canReload), 50);
    document.addEventListener("visibilitychange", comeBack);
    window.addEventListener("pageshow", showAgain);
    for (const name of TOUCHES) window.addEventListener(name, touch, true);
    return () => {
      arrivedAt = 0;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", comeBack);
      window.removeEventListener("pageshow", showAgain);
      for (const name of TOUCHES) window.removeEventListener(name, touch, true);
    };
  }, [page]);

  return children;
}
