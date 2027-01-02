import { QueryClient } from "@tanstack/react-query";
import { Platform } from "react-native";

import type { PageData } from "./site/pageData";

export const queryClient = new QueryClient();

// The website's pages arrive with the tricks they show, so nobody waits for
// them. They are loaded again in the background, in case they changed since.
if (Platform.OS === "web" && typeof window !== "undefined") {
  const { pageData } = window as { pageData?: PageData };
  for (const [key, value] of pageData ?? []) {
    queryClient.setQueryData(key, value, { updatedAt: 0 });
  }
}
