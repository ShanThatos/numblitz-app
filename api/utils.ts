import { useCallback, useRef } from "react";
import {
  hashKey,
  useQuery,
  useQueryClient,
  UseQueryOptions,
} from "@tanstack/react-query";
import { supabase } from "~/lib/clients";
import { fetchWithRetry } from "~/lib/fetchWithRetry";
import { useFocusEffect } from "expo-router";

/** Also loads it again when people come back to the page, unless it is still fresh (`staleTime`). */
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

interface MathgenFetchOptions extends RequestInit {
  path?: string;
  params?: Record<string, string>;
}

const getServerUrl = async () =>
  await supabase.rpc("get_numblitz_server").throwOnError();

/**
 * The returned function stays the same when the server address loads or changes,
 * so effects that depend on it do not run again.
 */
export const useMathgenFetchJson = () => {
  const queryClient = useQueryClient();
  const { refetch: refetchServerUrl } = useQuery({
    queryKey: ["mathgen-api-url"],
    queryFn: getServerUrl,
  });

  return useCallback(
    async (options: MathgenFetchOptions) => {
      let urlData = queryClient.getQueryData<
        Awaited<ReturnType<typeof getServerUrl>>
      >(["mathgen-api-url"]);
      if (!urlData?.data) {
        urlData = (await refetchServerUrl()).data;
      }
      const apiUrl = process.env.EXPO_PUBLIC_MATHGEN_API_URL ?? urlData?.data;
      if (!apiUrl) {
        throw new Error("No API URL found");
      }

      const { path, params, ...rest } = options;
      const baseUrl = new URL(apiUrl);
      const basePath = baseUrl.pathname.endsWith("/")
        ? baseUrl.pathname.substring(0, baseUrl.pathname.length - 1)
        : baseUrl.pathname;
      const url = new URL(basePath + (path ?? ""), baseUrl.origin);

      if (params) {
        url.search = new URLSearchParams(params).toString();
      }
      const response = await fetchWithRetry(url.toString(), rest);
      return (await response.json()) as unknown;
    },
    [queryClient, refetchServerUrl],
  );
};
