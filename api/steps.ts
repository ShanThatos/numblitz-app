import { useQuery } from "@tanstack/react-query";
import { Solutions } from "~/lib/trickPage";
import * as z from "zod/mini";
import { askMathgen } from "./mathgen/server";
import { MathProblem } from "./types";

const Answer = z.object({ solutions: Solutions });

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
      const { solutions } = await askMathgen(client, Answer, {
        path: "/steps",
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trick, problems: solved }),
      });
      return solutions;
    },
    enabled: !!trick && !!solved.length,
    staleTime: Infinity,
  });
  return data ?? [];
};
