import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useMathgenFetchJson } from "../utils";

export interface ProblemSearch {
  problem: string | null;
  tricks: {
    name: string;
    why: string;
    start?: string;
  }[];
}

export const useProblemSearch = (text: string) => {
  const fetchJson = useMathgenFetchJson();
  return useQuery({
    queryKey: ["problem-search", text],
    queryFn: async () => {
      const answer = (await fetchJson({
        path: "/search",
        params: { text },
      })) as Partial<ProblemSearch>;
      if (!answer.tricks) throw new Error("the server sent no tricks");
      return answer as ProblemSearch;
    },
    enabled: !!text,
    retry: false,
    staleTime: Infinity,
    placeholderData: keepPreviousData,
  });
};
