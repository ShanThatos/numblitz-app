import { useProgress } from "~/api/progress";
import { useTricks } from "~/api/tricks";
import { useSession } from "~/components/contexts/session";
import { ProgressView } from "~/components/screens/progress/ProgressView";
import { BandPage } from "~/components/ui/BandPage";
import { Loading } from "~/components/ui/Loading";
import { SplitPagePlaceholder } from "~/components/ui/Placeholders";
import { View } from "react-native";

/** What is done, for everyone. Members also see what to practice next. */
export default function ProgressScreen() {
  const { session, loading } = useSession();
  const { data: progress, isError, refetch: refetchProgress } = useProgress();
  const { data: tricks, isError: failed, refetch } = useTricks();

  // Without an answer about the membership, the rest still works.
  if (!tricks || loading || (session && !progress && !isError)) {
    return (
      <View className="flex-1 bg-page">
        <Loading failed={failed && !tricks} onRetry={() => void refetch()}>
          <SplitPagePlaceholder page={BandPage} />
        </Loading>
      </View>
    );
  }
  return (
    <ProgressView
      progress={session && progress?.member ? progress : undefined}
      tricks={tricks}
      onRetry={isError && !progress ? () => void refetchProgress() : undefined}
    />
  );
}
