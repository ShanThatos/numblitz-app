import { QueryClient, queryOptions } from "@tanstack/react-query";
import { check } from "~/lib/check";
import { supabase } from "~/lib/clients";
import { Refusal, request } from "~/lib/requests";
import * as z from "zod/mini";

export const serverAddressQuery = queryOptions({
  queryKey: ["mathgen-api-url"],
  queryFn: async () =>
    (await supabase.rpc("get_numblitz_server").throwOnError()).data,
  staleTime: Infinity,
  gcTime: Infinity,
});

interface Question extends RequestInit {
  path: string;
  params?: Record<string, string>;
}

export const askMathgen = async <S extends z.core.$ZodType>(
  client: QueryClient,
  schema: S,
  { path, params, ...options }: Question,
): Promise<z.output<S>> => {
  const address =
    process.env.EXPO_PUBLIC_MATHGEN_API_URL ??
    (await client.query(serverAddressQuery));
  if (!address) throw new Error("No API URL found");
  const query = params && `?${new URLSearchParams(params).toString()}`;
  const response = await request(
    address.replace(/\/$/, "") + path + (query ?? ""),
    options,
  );
  if (!response.ok) throw new Refusal(undefined, response.status);
  return check(schema, await response.json(), path);
};
