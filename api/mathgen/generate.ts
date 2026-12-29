import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "~/lib/clients";
import { FIGURES } from "~/lib/figure";
import { findLevel } from "~/lib/level";
import { MathProblem } from "../types";
import { useMathgenFetchJson } from "../utils";

interface GenerateModelResponse {
  /** Missing where the server refuses, such as a topic for members. */
  problems?: MathProblem[];
}

/** Who asks. Only topics for members need it. */
const signedIn = async () => {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token && { headers: { Authorization: `Bearer ${token}` } };
};

/** Elementary school gets the easier problems of a topic. */
export const useGenerateModelProblems = () => {
  const client = useQueryClient();
  const mathgenFetchJson = useMathgenFetchJson();

  return useCallback(
    async (modelName: string, amount: number, isForMembers = false) =>
      (await mathgenFetchJson({
        path: `/generate/model/${modelName}`,
        params: {
          amount: amount.toString(),
          figures: FIGURES.toString(),
          level: await findLevel(client),
        },
        method: "GET",
        ...(isForMembers && (await signedIn())),
      })) as GenerateModelResponse,
    [mathgenFetchJson, client],
  );
};
