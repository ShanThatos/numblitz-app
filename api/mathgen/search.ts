import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { askMathgen } from "./server";

export interface ProblemSearch {
  problem: string | null;
  tricks: {
    name: string;
    why: string;
    start?: string;
  }[];
}

export const useProblemSearch = (text: string) =>
  useQuery({
    queryKey: ["problem-search", text],
    queryFn: async ({ client, signal }) => {
      const answer = (await askMathgen(client, {
        path: "/search",
        params: { text },
        signal,
      })) as Partial<ProblemSearch>;
      if (!answer.tricks) throw new Error("the server sent no tricks");
      return answer as ProblemSearch;
    },
    enabled: !!text,
    staleTime: Infinity,
    placeholderData: keepPreviousData,
  });
