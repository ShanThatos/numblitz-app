import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { trickQuery } from "~/api/tricks";
import { pageHead, siteUrl, trickNameIn } from "~/lib/site/pageHead";
import { usePathname } from "expo-router";
import { Platform } from "react-native";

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
    document.title = title;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", description);
    document
      .querySelector('link[rel="canonical"]')
      ?.setAttribute("href", siteUrl(path));
  }, [name, pathname, trick]);
}
