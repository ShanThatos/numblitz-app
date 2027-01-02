import { usePrefetchQuery } from "@tanstack/react-query";
import { useIsLocked } from "~/api/lock";
import { serverAddressQuery } from "~/api/mathgen/server";
import { useBestScores } from "~/api/scores";
import { useTrick } from "~/api/tricks";
import NotFoundScreen from "~/app/+not-found";
import { TrickPlaceholder } from "~/components/screens/trick/TrickPlaceholder";
import TrickScreen from "~/components/screens/trick/TrickScreen";
import { Loading } from "~/components/ui/Loading";
import { loadPageData } from "~/lib/site/pageData";
import { findPart } from "~/lib/trickPage";
import { useLocalSearchParams, useRouter } from "expo-router";
import { View } from "react-native";

import type { GenerateMetadataFunction } from "expo-router/server";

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
    part?: string;
  }>();
  const { data: trick, isError, refetch } = useTrick(model);
  usePrefetchQuery(serverAddressQuery);
  const { data: best, refetch: refetchBest } = useBestScores();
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
      firstTab={findPart(trick.lesson.sections, part)}
      bestScore={best?.[trick.id]}
      isLocked={isLocked(trick)}
      onPractice={() => {
        startQuiz("off");
      }}
      onQuiz={() => {
        startQuiz();
      }}
      onRefresh={() => {
        void refetch();
        void refetchBest();
      }}
    />
  );
}
