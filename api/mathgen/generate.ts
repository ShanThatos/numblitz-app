import { queryOptions } from "@tanstack/react-query";
import { supabase } from "~/lib/clients";
import { FIGURES } from "~/lib/figure";
import { findLevel } from "~/lib/level";
import * as z from "zod/mini";
import { MathProblem } from "../types";
import { askMathgen } from "./server";

const signedIn = async () => {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token && { headers: { Authorization: `Bearer ${token}` } };
};

const Problems = z.object({ problems: z.array(MathProblem) });

interface Batch {
  use: "quiz" | "practice";
  number: number;
}

/** Each batch is asked for once and forgotten after its use, so nobody gets the same problems twice. */
export const problemsQuery = (
  trick: { name: string; for_members: boolean } | null | undefined,
  amount: number,
  { use, number }: Batch,
) =>
  queryOptions({
    queryKey: [
      "problems",
      trick?.name,
      trick?.for_members,
      amount,
      use,
      number,
    ],
    queryFn: async ({ client, signal }) => {
      const { problems } = await askMathgen(client, Problems, {
        path: `/generate/model/${trick?.name ?? ""}`,
        params: {
          amount: amount.toString(),
          figures: FIGURES.toString(),
          level: await findLevel(client),
        },
        signal,
        ...(trick?.for_members && (await signedIn())),
      });
      if (!problems.length) throw new Error("the server sent no problems");
      return problems;
    },
    staleTime: "static",
    gcTime: 0,
  });
