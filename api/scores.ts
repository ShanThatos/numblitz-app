import { useUser } from "~/components/contexts/session";
import { supabase } from "~/lib/clients";
import { useQueryFocusRefetch } from "./utils";

/** A trick counts as done once one quiz reaches this score. */
export const DONE_SCORE = 80;

/** The learner's best score for each trick, by its id. Empty when signed out. */
export const useBestScores = () => {
  const id = useUser()?.id ?? "";

  return useQueryFocusRefetch({
    queryKey: ["best-scores", id],
    queryFn: async () => {
      // Pulling down to refresh runs this even when it is turned off below.
      if (!id) return {};
      const { data } = await supabase
        .from("models_top_practice_quiz_scores_view")
        .select("model_id, topscores")
        .eq("user_id", id)
        .throwOnError();
      const best: Record<number, number | undefined> = {};
      for (const { model_id: id, topscores } of data) {
        if (id !== null) best[id] = topscores?.[0];
      }
      return best;
    },
    enabled: !!id,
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
