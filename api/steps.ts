import { useQuery } from "@tanstack/react-query";
import { Solution } from "~/lib/trickPage";
import { askMathgen } from "./mathgen/server";
import { MathProblem } from "./types";

export const useSolutions = (
  trick: string | undefined,
  problems: MathProblem[],
) => {
  const solved = problems.map(({ question, units, answer, choices, made }) => ({
    question,
    units,
    answer,
    choices,
    made,
  }));
  const { data } = useQuery({
    queryKey: ["steps", trick, solved],
    queryFn: async ({ client }) => {
      const { solutions } = (await askMathgen(client, {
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
  });
  return data ?? [];
};
