import { PropsWithChildren, useEffect } from "react";
import { isAppBusy, isQuietSection } from "~/lib/busy";
import { trickNameIn } from "~/lib/site/pageHead";
import { usePathname } from "expo-router";

const KEY = "last-reload";
const CHECK_EVERY_MS = 60_000;
const FRESH_FOR_MS = 5000;
/** Any page has the same code. This one is quick, because it needs no data. */
const ANY_PAGE = "/support";
const TOUCHES = ["pointerdown", "keydown", "wheel"];

const canReload = (page: string) =>
  isQuietSection(page) || (!!trickNameIn(page) && !page.endsWith("/quiz"));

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

export function AppUpdates({ children }: PropsWithChildren) {
  const page = usePathname();

  useEffect(() => {
    let arrivedAt = 0;
    const touch = () => {
      arrivedAt = 0;
    };
    const arrive = async (pages: (page: string) => boolean) => {
      arrivedAt = Date.now();
      await check().catch(() => undefined);
      if (
        newCode &&
        pages(page) &&
        // The router changes the address a moment after the page.
        window.location.pathname === page &&
        Date.now() - arrivedAt < FRESH_FOR_MS &&
        !isAppBusy()
      )
        reload();
    };
    const comeBack = () => {
      if (document.visibilityState === "visible") void arrive(isQuietSection);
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
