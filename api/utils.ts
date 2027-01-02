import { useCallback, useRef } from "react";
import { useQuery, UseQueryOptions } from "@tanstack/react-query";
import { useFocusEffect } from "expo-router";

export const useQueryFocusRefetch = <T>(options: UseQueryOptions<T>) => {
  const firstRender = useRef(true);

  const result = useQuery(options);
  const { refetch } = result;
  // refetch() runs even a query that is turned off, such as scores without a user.
  const isOff = options.enabled === false;

  useFocusEffect(
    useCallback(() => {
      if (firstRender.current) {
        firstRender.current = false;
        return;
      }

      if (!isOff) void refetch();
    }, [isOff, refetch]),
  );

  return result;
};
