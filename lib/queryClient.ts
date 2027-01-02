import { QueryClient } from "@tanstack/react-query";
import { Platform } from "react-native";

import type { PageData } from "./site/pageData";

export const queryClient = new QueryClient();

// `app/+html.tsx` writes it into the website's pages.
if (Platform.OS === "web" && typeof window !== "undefined") {
  const { pageData } = window as { pageData?: PageData };
  for (const [key, value] of pageData ?? []) {
    queryClient.setQueryData(key, value);
  }
}
