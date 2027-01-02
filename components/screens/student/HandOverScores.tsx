import { useEffect } from "react";
import { useScoreUser } from "~/api/parent";
import { queryClient } from "~/lib/queryClient";
import { handOverDeviceScores } from "~/lib/quiz/deviceScores";
import { saveKeptScore } from "~/lib/quiz/pendingScore";
import { refreshBestScores } from "~/lib/quiz/refreshBestScores";

/**
 * Moves the scores of this device to the account after signing in. With a new account that waits for a
 * parent's yes, they stay on the device until then.
 */
export function HandOverScores() {
  const { userId, loading } = useScoreUser();
  useEffect(() => {
    if (!userId || loading) return;
    // From here on only the account's scores count, also after signing out.
    void handOverDeviceScores()
      .then(() => {
        queryClient.removeQueries({ queryKey: ["best-scores", ""] });
        return refreshBestScores(queryClient);
      })
      .catch((error: unknown) => {
        console.error(error);
      });
    void saveKeptScore(userId)
      .then(() => refreshBestScores(queryClient))
      .catch((error: unknown) => {
        console.error(error);
      });
  }, [loading, userId]);
  return null;
}
