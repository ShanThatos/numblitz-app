import { useState } from "react";
import { messageFor, TournamentRefusal } from "~/api/tournaments";
import { useStopTutor, useTutorPermission } from "~/api/tutor";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { PlainPage } from "~/components/ui/PlainPage";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";

/** Where the second email to a parent leads. Nobody needs to be signed in here. */
export default function TutorPermissionScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const { data, error, refetch } = useTutorPermission(token);
  const stop = useStopTutor(token);
  const [isSure, setIsSure] = useState(false);

  if (stop.isSuccess) {
    return (
      <PlainPage title="The tutor is closed" parent="/">
        <Text className="text-lg leading-7">
          Its chats, photos and note are deleted. Everything else in the account
          stays.
        </Text>
      </PlainPage>
    );
  }
  if (error instanceof TournamentRefusal) {
    return (
      <PlainPage title="This link doesn’t work" parent="/">
        <Text className="text-lg leading-7">
          The tutor may already be closed. If not, open the link from our email
          again.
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
    <PlainPage
      title={`Your permission for ${data.name ?? "the tutor"}`}
      parent="/"
    >
      <Text className="text-lg leading-7">
        You said that {data.name ?? "your student"} can use the math tutor,
        which is an AI. To take that back, close the tutor. This deletes all its
        chats, its photos and its note about how they do in math.
      </Text>
      {isSure && (
        <Text role="alert" className="font-semibold">
          Are you sure? You can’t undo this.
        </Text>
      )}
      <Problem>{stop.error ? messageFor(stop.error) : ""}</Problem>
      <View className="gap-3">
        <Button
          look="outline"
          loading={stop.isPending}
          onPress={() => {
            if (isSure) stop.mutate();
            else setIsSure(true);
          }}
        >
          {isSure ? "Yes, close it" : "Close the tutor"}
        </Button>
        {isSure && (
          <Button
            disabled={stop.isPending}
            onPress={() => {
              setIsSure(false);
            }}
          >
            Keep the tutor
          </Button>
        )}
      </View>
      <PrivacyLink />
    </PlainPage>
  );
}
