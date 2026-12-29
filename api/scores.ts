import { useSession, useUser } from "~/components/contexts/session";
import { supabase } from "~/lib/clients";
import { BestScores, getDeviceScores } from "~/lib/quiz/deviceScores";
import { useScoreUser } from "./parent";
import { useQueryFocusRefetch } from "./utils";

/** A trick counts as done once one quiz reaches this score. */
export const DONE_SCORE = 80;

export const isDone = (best: BestScores | undefined, trickId: number) =>
  (best?.[trickId] ?? 0) >= DONE_SCORE;

/** From the account, or from this device when signed out or before a parent agreed. Never from both. */
export const useBestScores = () => {
  const { session, loading } = useSession();
  const { isWaiting } = useScoreUser();
  const id = isWaiting ? "" : (session?.user.id ?? "");

  return useQueryFocusRefetch({
    queryKey: ["best-scores", id],
    queryFn: async () => {
      if (!id) return getDeviceScores();
      const { data } = await supabase
        .from("models_top_practice_quiz_scores_view")
        .select("model_id, topscores")
        .eq("user_id", id)
        .throwOnError();
      const best: BestScores = {};
      for (const { model_id: id, topscores } of data) {
        if (id !== null) best[id] = topscores?.[0];
      }
      return best;
    },
    enabled: !loading,
  });
};

export const usePracticeQuizScores = () => {
  const id = useUser()?.id ?? "";
  return useQueryFocusRefetch({
    queryKey: ["practice-quiz-scores", id],
    queryFn: async () =>
      await supabase
        .from("scores")
        .select("id, created_at, model_id, score:result->score")
        .eq("user_id", id)
        .eq("type", "practice_quiz")
        .order("created_at", { ascending: false })
        .throwOnError(),
    enabled: !!id,
  });
};

export const usePracticeQuizScore = (quizId: number) => {
  const id = useUser()?.id ?? "";
  return useQueryFocusRefetch({
    queryKey: ["practice-quiz-score", id, quizId],
    queryFn: async () =>
      await supabase
        .from("scores")
        .select("*")
        .eq("user_id", id)
        .eq("type", "practice_quiz")
        .eq("id", quizId)
        .single()
        .throwOnError(),
    enabled: !!id,
  });
};
