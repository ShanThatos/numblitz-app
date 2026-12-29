import { useMutation } from "@tanstack/react-query";
import { allow, useParentsRequest } from "~/api/parent";
import { messageFor, TournamentRefusal } from "~/api/tournaments";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { PlainPage } from "~/components/ui/PlainPage";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";

/**
 * Where the link in the email to a parent leads, for one who isn't beside the student. Opening it says
 * nothing yet, because mail programs open links too.
 */
export default function AllowScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const { data, error, refetch } = useParentsRequest(token);
  const say = useMutation({ mutationFn: () => allow(token) });

  if (say.isSuccess) {
    return (
      <PlainPage title="Thank You" parent="/">
        <Text className="text-lg leading-7">
          Your student can go on now. Tomorrow we’ll email you a link to your
          parent page, where you can see their progress and change your mind.
        </Text>
      </PlainPage>
    );
  }
  if (error instanceof TournamentRefusal) {
    return (
      <PlainPage title="This link doesn’t work" parent="/">
        <Text className="text-lg leading-7">
          It may be too old, or you already said yes. If your student is still
          waiting, they can send you a new one.
        </Text>
      </PlainPage>
    );
  }
  if (!data) {
    return (
      <View className="flex-1 bg-page">
        <Loading failed={!!error} onRetry={() => void refetch()} />
      </View>
    );
  }
  return (
    <PlainPage title="Your Permission" parent="/">
      <Text className="text-lg leading-7">
        <Text className="text-lg font-bold">{data.account}</Text> would like to
        use NumBlitz. By saying yes, you confirm that you’re the parent or
        guardian and that your student may use NumBlitz and its AI math tutor,
        as our email explains.
      </Text>
      <Problem>{say.error ? messageFor(say.error) : ""}</Problem>
      <Button
        loading={say.isPending}
        onPress={() => {
          say.mutate();
        }}
      >
        Yes, I Give Permission
      </Button>
      <Text className="leading-6 text-soft">
        If you don’t agree, close this page. We then delete the request.
      </Text>
      <PrivacyLink />
    </PlainPage>
  );
}
