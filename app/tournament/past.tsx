import { useProgress } from "~/api/progress";
import { useSession } from "~/components/contexts/session";
import { SectionPage } from "~/components/screens/sections/SectionPage";
import { practiceRows } from "~/components/screens/tests/rows";
import { IconButton } from "~/components/ui/IconButton";
import { LinkRows } from "~/components/ui/LinkRows";
import { Loading } from "~/components/ui/Loading";
import useGoBack from "~/hooks/use-go-back";
import { Redirect } from "expo-router";
import { ChevronLeft } from "lucide-react-native";

export default function PastTestsScreen() {
  const { session, loading } = useSession();
  const { data: progress, isError, refetch } = useProgress();
  const goBack = useGoBack("/tests");
  if ((!session && !loading) || progress?.member === false)
    return <Redirect href="/tests" />;
  return (
    <SectionPage
      title="Past Practice Tests"
      narrow
      hasAccountButton={false}
      before={
        <IconButton
          icon={ChevronLeft}
          label="Back"
          className="-ml-2"
          onPress={goBack}
        />
      }
    >
      {progress ? (
        <LinkRows rows={practiceRows(progress)} />
      ) : (
        <Loading failed={isError} onRetry={() => void refetch()} />
      )}
    </SectionPage>
  );
}
