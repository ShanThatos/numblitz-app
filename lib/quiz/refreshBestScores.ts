import { QueryClient } from "@tanstack/react-query";

/**
 * Asks for the best scores again, after one was saved. While the first answer
 * is still on its way, invalidating alone would keep that older one, so it is
 * canceled first.
 */
export const refreshBestScores = async (client: QueryClient) => {
  await client.cancelQueries({ queryKey: ["best-scores"] });
  await client.invalidateQueries({ queryKey: ["best-scores"] });
};
