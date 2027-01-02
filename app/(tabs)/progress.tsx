import { useFamilies } from "~/api/families";
import { useProgress } from "~/api/progress";
import { useTricks } from "~/api/tricks";
import { useSession } from "~/components/contexts/session";
import { ProgressView } from "~/components/screens/progress/ProgressView";
import { SectionPage } from "~/components/screens/sections/SectionPage";
import { BandPage } from "~/components/ui/BandPage";
import { Loading } from "~/components/ui/Loading";
import { SplitPagePlaceholder } from "~/components/ui/Placeholders";

export default function ProgressScreen() {
  const { session, loading } = useSession();
  const { data: progress, isError, refetch: refetchProgress } = useProgress();
  const { data: tricks } = useTricks();
  const { families, failed, refresh } = useFamilies();

  if (failed && !families) {
    return (
      <SectionPage title="Progress">
        <Loading failed onRetry={() => void refresh()} />
      </SectionPage>
    );
  }
  if (!tricks || !families || loading || (session && !progress && !isError)) {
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
