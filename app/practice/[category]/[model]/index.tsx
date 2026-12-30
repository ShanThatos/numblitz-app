import { useIsLocked } from "~/api/lock";
import { useBestScores } from "~/api/scores";
import { useTrick } from "~/api/tricks";
import NotFoundScreen from "~/app/+not-found";
import { useSession } from "~/components/contexts/session";
import { TrickPlaceholder } from "~/components/screens/trick/TrickPlaceholder";
import TrickScreen from "~/components/screens/trick/TrickScreen";
import { Loading } from "~/components/ui/Loading";
import { ACCOUNT } from "~/lib/account";
import { loadPageData } from "~/lib/site/pageData";
import { useLocalSearchParams, useRouter } from "expo-router";
import { View } from "react-native";

import type { GenerateMetadataFunction } from "expo-router/server";

/** Runs on the server. `app/+html.tsx` then writes the page with it. */
export const generateMetadata: GenerateMetadataFunction = async (
  _,
  { model },
) => {
  await loadPageData(String(model));
  return null;
};

export default function TrickRoute() {
  const router = useRouter();
  const { category, model, part } = useLocalSearchParams<{
    category: string;
    model: string;
    /** The tab to open, counted from 1. The search links to it. */
    part?: string;
  }>();
  const { data: trick, isError, refetch } = useTrick(model);
  const { data: best, refetch: refetchBest } = useBestScores();
  const { session } = useSession();
  const isLocked = useIsLocked([trick]);

  if (trick === null) return <NotFoundScreen />;
  if (!trick) {
    return (
      <View className="flex-1 bg-page">
        <Loading parent="/" failed={isError} onRetry={() => void refetch()}>
          <TrickPlaceholder name={model} />
        </Loading>
      </View>
    );
  }

  const startQuiz = (clock?: "off") => {
    router.push({
      pathname: "/practice/[category]/[model]/quiz",
      params: { category, model, ...(clock && { clock }) },
    });
  };

  return (
    <TrickScreen
      key={trick.name}
      trick={trick}
      firstTab={Number(part ?? 1) - 1}
      bestScore={best?.[trick.id]}
      isLocked={isLocked(trick)}
      onPractice={() => {
        startQuiz("off");
      }}
      onQuiz={() => {
        startQuiz();
      }}
      onSignIn={
        session
          ? undefined
          : () => {
              router.push(ACCOUNT);
            }
      }
      onSeeMembership={() => {
        router.push("/membership");
      }}
      onRefresh={() => {
        void refetch();
        void refetchBest();
      }}
    />
  );
}
