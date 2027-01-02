import { QueryClient, useQuery } from "@tanstack/react-query";
import { handOverDeviceScores } from "~/lib/quiz/deviceScores";
import { saveKeptScores } from "~/lib/quiz/pendingScore";
import { refreshBestScores } from "~/lib/quiz/refreshBestScores";
import { useScoreUser } from "./parent";

/**
 * Sends the scores on this device to the account. As a query it tries again by
 * itself when the connection is back or someone returns to the app.
 */
export const useHandOver = () => {
  const { userId, loading } = useScoreUser();
  return useQuery({
    queryKey: ["hand-over", userId],
    queryFn: async ({ client }) => {
      if (!userId) return null;
      // In this order: the account takes the device's best scores only while it has no others.
      const hadBest = await handOverDeviceScores();
      const saved = await saveKeptScores(userId);
      if (hadBest) client.removeQueries({ queryKey: ["best-scores", ""] });
      if (hadBest || saved) {
        void refreshBestScores(client);
        void client.invalidateQueries({ queryKey: ["progress"] });
      }
      return null;
    },
    enabled: !!userId && !loading,
    staleTime: 0,
    // The results page starts it by itself, once the new score is there.
    refetchOnMount: false,
  });
};

/** One that is under way may have missed a new score, so it is canceled first. */
export const handOverNow = async (client: QueryClient) => {
  await client.cancelQueries({ queryKey: ["hand-over"] });
  await client.invalidateQueries({ queryKey: ["hand-over"] });
};
