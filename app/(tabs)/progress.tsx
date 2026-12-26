import { useProgress } from "~/api/progress";
import { useTricks } from "~/api/tricks";
import { useSession } from "~/components/contexts/session";
import { ProgressView } from "~/components/screens/progress/ProgressView";
import { SectionPage } from "~/components/screens/sections/SectionPage";
import { BandPage } from "~/components/ui/BandPage";
import { Loading } from "~/components/ui/Loading";
import { SplitPagePlaceholder } from "~/components/ui/Placeholders";

/** What is done, for everyone. Members also see what to practice next. */
export default function ProgressScreen() {
  const { session, loading } = useSession();
  const { data: progress, isError, refetch: refetchProgress } = useProgress();
  const { data: tricks, isError: failed, refetch } = useTricks();

  if (failed && !tricks) {
    return (
      <SectionPage title="Progress">
        <Loading failed onRetry={() => void refetch()} />
      </SectionPage>
    );
  }
  // Without an answer about the membership, the rest still works.
  if (!tricks || loading || (session && !progress && !isError)) {
    return <SplitPagePlaceholder page={BandPage} />;
  }
  return (
    <ProgressView
      progress={session && progress?.member ? progress : undefined}
      tricks={tricks}
      onRetry={isError && !progress ? () => void refetchProgress() : undefined}
    />
  );
}
