import { useCallback, useRef } from "react";
import {
  hashKey,
  useQuery,
  useQueryClient,
  UseQueryOptions,
} from "@tanstack/react-query";
import { useFocusEffect } from "expo-router";

export const useQueryFocusRefetch = <T>(options: UseQueryOptions<T>) => {
  const firstRender = useRef(true);
  const queryClient = useQueryClient();
  const hash = hashKey(options.queryKey);

  useFocusEffect(
    useCallback(() => {
      if (firstRender.current) {
        firstRender.current = false;
        return;
      }

      void queryClient.refetchQueries({
        stale: true,
        predicate: ({ queryHash }) => queryHash === hash,
      });
    }, [queryClient, hash]),
  );

  return useQuery(options);
};
