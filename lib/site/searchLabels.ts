import { TAB_NAMES } from "~/components/screens/home/LearnTabs";
import { siteUrl } from "~/lib/site/pageHead";
import { drawerPath } from "~/lib/trickPage";

import type { Trick } from "~/api/tricks";

/**
 * What Google shows above a result in place of its address, such as "NumBlitz > Mental Math:
 * Multiplying > Multiplying by 5". The form is from schema.org.
 */
export const searchLabels = (path: string, trick?: Trick | null) => {
  if (trick) {
    const { drawer, title } = trick;
    const trail = [
      {
        name: `${TAB_NAMES[drawer.tab]}: ${drawer.title}`,
        item: siteUrl(drawerPath(trick)),
      },
      { name: title, item: siteUrl(path) },
    ];
    return {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: trail.map((place, i) => ({
        "@type": "ListItem",
        position: i + 1,
        ...place,
      })),
    };
  }
  if (path !== "/") return;
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "NumBlitz",
    url: siteUrl("/"),
  };
};
