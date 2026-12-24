import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useMathgenFetchJson } from "../utils";

export interface ProblemSearch {
  /** The problem as it was understood, or null when the text is not a problem. */
  problem: string | null;
  /** Best first. */
  tricks: {
    name: string;
    /** Why the trick works on this problem. */
    why: string;
    /** How it starts on this problem. */
    start?: string;
  }[];
}

/** The tricks that work on a problem that someone typed. */
export const useProblemSearch = (text: string) => {
  const fetchJson = useMathgenFetchJson();
  return useQuery({
    queryKey: ["problem-search", text],
    queryFn: async () => {
      const answer = (await fetchJson({
        path: "/search",
        params: { text },
      })) as Partial<ProblemSearch>;
      // The backup server only makes problems.
      if (!answer.tricks) throw new Error("this server cannot search");
      return answer as ProblemSearch;
    },
    enabled: !!text,
    retry: false,
    staleTime: Infinity,
    placeholderData: keepPreviousData,
  });
};
