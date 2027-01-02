import { keepPreviousData, useQuery } from "@tanstack/react-query";
import * as z from "zod/mini";
import { askMathgen } from "./server";

const ProblemSearch = z.object({
  problem: z.nullable(z.string()),
  tricks: z.array(
    z.object({
      name: z.string(),
      why: z.string(),
      start: z.optional(z.string()),
    }),
  ),
});
export type ProblemSearch = z.infer<typeof ProblemSearch>;

export const useProblemSearch = (text: string) =>
  useQuery({
    queryKey: ["problem-search", text],
    queryFn: ({ client, signal }) =>
      askMathgen(client, ProblemSearch, {
        path: "/search",
        params: { text },
        signal,
      }),
    enabled: !!text,
    staleTime: Infinity,
    placeholderData: keepPreviousData,
  });
