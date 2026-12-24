import { useCallback, useRef } from "react";
import {
  useQuery,
  useQueryClient,
  UseQueryOptions,
} from "@tanstack/react-query";
import { supabase } from "~/lib/clients";
import { fetchWithRetry } from "~/lib/fetchWithRetry";
import { useFocusEffect } from "expo-router";

export const useQueryFocusRefetch = <T>(options: UseQueryOptions<T>) => {
  const firstRender = useRef(true);

  // options.queryFn = async () => {
  //   await new Promise((resolve) => setTimeout(resolve, 5000));
  //   return await options.queryFn();
  // };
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
      console.log("fetching", url.toString());
      const response = await fetchWithRetry(url.toString(), rest);
      return (await response.json()) as unknown;
    },
    [queryClient, refetchServerUrl],
  );
};
