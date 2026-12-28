import { useQuery } from "@tanstack/react-query";
import { Solution } from "~/lib/trickPage";
import { MathProblem } from "./types";
import { useMathgenFetchJson } from "./utils";

/**
 * How to work out each problem with its own numbers, or null where only the
 * answer helps. The server makes them, and only for problems that come
 * with their answers. Without a connection there are none.
 */
export const useSolutions = (
  trick: string | undefined,
  problems: MathProblem[],
) => {
  const mathgenFetchJson = useMathgenFetchJson();
  const solved = problems.map(({ question, units, answer, choices, made }) => ({
    question,
    units,
    answer,
    choices,
    made,
  }));
  const { data } = useQuery({
    queryKey: ["steps", trick, solved],
    queryFn: async () => {
      const { solutions } = (await mathgenFetchJson({
        path: "/steps",
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trick, problems: solved }),
      })) as {
        solutions?: (Solution[] | null)[];
      };
      return solutions ?? [];
    },
    enabled: !!trick && !!solved.length,
    staleTime: Infinity,
    // Each request is tried again already.
    retry: false,
  });
  return data ?? [];
};
