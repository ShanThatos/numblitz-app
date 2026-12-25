import { messageFor, TournamentRefusal, useMail } from "~/api/tournaments";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { PlainPage } from "~/components/ui/PlainPage";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";

/**
 * Where "Stop these emails" leads. Opening it is enough to stop them, so that one press does it.
 * Nobody needs to be signed in here.
 */
export default function TournamentMailStopScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const { stopped, change } = useMail(token);

  if (stopped.error instanceof TournamentRefusal) {
    return (
      <PlainPage title="This link no longer works">
        <Text className="text-lg leading-7">
          The account it was for is deleted, so no more emails will come.
        </Text>
      </PlainPage>
    );
  }
  if (!stopped.data) {
    return (
      <View className="flex-1 bg-page">
        <Loading
          failed={stopped.isError}
          onRetry={() => void stopped.refetch()}
        />
      </View>
    );
  }

  const isStopped = stopped.data.stopped;
  return (
    <PlainPage
      title={isStopped ? "These emails are stopped" : "You’ll get these emails"}
    >
      <Text className="text-lg leading-7">
        {isStopped
          ? "We won’t email you before competitions or when results are out. The account stays, and your child can still compete."
          : "We’ll email you before a competition and when its results are out."}
      </Text>
      <Problem>{change.error ? messageFor(change.error) : ""}</Problem>
      <Button
        look="outline"
        loading={change.isPending}
        onPress={() => {
          change.mutate(!isStopped);
        }}
      >
        {isStopped ? "Send them again" : "Stop these emails"}
      </Button>
      <PrivacyLink />
    </PlainPage>
  );
}
