import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { trickQuery } from "~/api/tricks";
import { pageHead, siteUrl, trickNameIn } from "~/lib/site/pageHead";
import { usePathname } from "expo-router";
import { Platform } from "react-native";

/** Longer than any browser needs to go back to a page. */
const LONGEST_WAIT_MS = 1000;

/**
 * Calls `then` once the address bar has the page too, which is after the app
 * does. Chrome gives a title to the address it is at, so one that is set too
 * early names the page that people leave, and is lost when they go back.
 */
const onceAddressIs = (pathname: string, then: () => void) => {
  const start = Date.now();
  let timer: ReturnType<typeof setTimeout>;
  const check = () => {
    const isThere =
      window.location.pathname === pathname ||
      Date.now() - start > LONGEST_WAIT_MS;
    if (isThere) then();
    else timer = setTimeout(check, 10);
  };
  // Not at once: the router changes the address right after the page.
  timer = setTimeout(check);
  return () => {
    clearTimeout(timer);
  };
};

/**
 * Keeps the title right while people move between pages of the website.
 * `app/+html.tsx` writes it for the page they open first.
 */
export default function usePageHead() {
  const pathname = usePathname();
  const name = trickNameIn(pathname);
  const { data: trick } = useQuery({
    ...trickQuery(name ?? ""),
    enabled: Platform.OS === "web" && !!name,
  });

  useEffect(() => {
    if (Platform.OS !== "web" || (name && trick === undefined)) return;
    const { title, description, path } = pageHead(pathname, trick);
    return onceAddressIs(pathname, () => {
      document.title = title;
      document
        .querySelector('meta[name="description"]')
        ?.setAttribute("content", description);
      document
        .querySelector('link[rel="canonical"]')
        ?.setAttribute("href", siteUrl(path));
    });
  }, [name, pathname, trick]);
}
