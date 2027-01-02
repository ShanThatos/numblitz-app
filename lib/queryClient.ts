import { QueryClient } from "@tanstack/react-query";
import { Platform } from "react-native";
import { retryDelay, retryLoading, retrySaving } from "./requests";

import type { PageData } from "./site/pageData";

const FRESH_MS = 10_000;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: FRESH_MS,
      retry: retryLoading,
      retryDelay,
      // Without a connection it fails and says so, instead of waiting in silence.
      networkMode: "always",
      refetchOnReconnect: true,
    },
    mutations: { retry: retrySaving, retryDelay, networkMode: "always" },
  },
});

// The website's pages arrive with the tricks they show, so nobody waits for
// them. They are loaded again in the background, in case they changed since.
if (Platform.OS === "web" && typeof window !== "undefined") {
  const { pageData } = window as { pageData?: PageData };
  for (const [key, value] of pageData ?? []) {
    queryClient.setQueryData(key, value, { updatedAt: 0 });
  }
}
