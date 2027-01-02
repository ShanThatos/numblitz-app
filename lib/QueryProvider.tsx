import { PropsWithChildren } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { Query } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createdAt } from "expo-updates";
import { queryClient } from "./queryClient";

const KEEP_MS = 30 * 24 * 60 * 60_000;
const KEPT = ["tricks", "trick-families", "topics", "trick"];

// What leaves the memory leaves the device too.
for (const key of KEPT)
  queryClient.setQueryDefaults([key], { gcTime: Infinity });

// Also after a failed refresh, which happens whenever there is no connection.
const isKept = ({ queryKey: [key], state: { data } }: Query) =>
  data !== undefined && data !== null && KEPT.includes(key as string);

/** Keeps the topics on the device, so that they open at once and without a connection. */
export const QueryProvider = ({ children }: PropsWithChildren) => (
  <PersistQueryClientProvider
    client={queryClient}
    persistOptions={{
      persister: createAsyncStoragePersister({
        storage: AsyncStorage,
        key: "topics",
      }),
      maxAge: KEEP_MS,
      // New code may need another shape, so each update starts without them.
      buster: createdAt?.toISOString() ?? "",
      dehydrateOptions: {
        shouldDehydrateQuery: isKept,
        shouldDehydrateMutation: () => false,
      },
    }}
  >
    {children}
  </PersistQueryClientProvider>
);
