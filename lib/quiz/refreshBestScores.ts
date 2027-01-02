import { QueryClient } from "@tanstack/react-query";

/**
 * While the first answer is still on its way, invalidating alone would keep
 * that older one, so it is canceled first.
 */
export const refreshBestScores = async (client: QueryClient) => {
  await client.cancelQueries({ queryKey: ["best-scores"] });
  await client.invalidateQueries({ queryKey: ["best-scores"] });
};
