import { useBestScores } from "~/api/scores";
import { useTrick } from "~/api/tricks";
import NotFoundScreen from "~/app/+not-found";
import TrickScreen from "~/components/screens/trick/TrickScreen";
import { Loading } from "~/components/ui/Loading";
import { parseMathText } from "~/lib/math";
import { useLocalSearchParams, useRouter } from "expo-router";
import Head from "expo-router/head";
import { Platform, View } from "react-native";

export default function TrickRoute() {
  const router = useRouter();
  const { category, model } = useLocalSearchParams<{
    category: string;
    model: string;
  }>();
  const { data: trick, isError, refetch } = useTrick(model);
  const { data: best, refetch: refetchBest } = useBestScores();

  if (trick === null) return <NotFoundScreen />;
  if (!trick) {
    return (
      <View className="flex-1 bg-page">
        <Loading failed={isError} onRetry={() => void refetch()} />
      </View>
    );
  }

  const startQuiz = (clock: "on" | "off") => {
    router.push({
      pathname: "/practice/[category]/[model]/quiz",
      params: { category, model, clock },
    });
  };

  return (
    <>
      {Platform.OS === "web" && (
        <Head>
          <title>{`${trick.title} | NumBlitz`}</title>
          <meta
            name="description"
            content={parseMathText(trick.lesson.idea)?.speech}
          />
        </Head>
      )}
      <TrickScreen
        key={trick.name}
        trick={trick}
        bestScore={best?.[trick.id]}
        onPractice={() => {
          startQuiz("off");
        }}
        onQuiz={() => {
          startQuiz("on");
        }}
        onRefresh={() => {
          void refetch();
          void refetchBest();
        }}
      />
    </>
  );
}
