import { useState } from "react";
import { messageFor } from "~/api/tournaments";
import { useClearTutorNote, useTutorNote } from "~/api/tutor";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { PlainPage } from "~/components/ui/PlainPage";
import { Text } from "~/components/ui/Text";
import { Redirect } from "expo-router";
import { View } from "react-native";

export const NOTE_TITLE = "What the tutor remembers";

/** The tutor's own note about the student, word for word. */
export function TutorNote() {
  const { data, error, refetch } = useTutorNote();
  const clear = useClearTutorNote();
  const [isSure, setIsSure] = useState(false);

  if (!data) {
    return (
      <View className="flex-1 bg-page">
        <Loading failed={!!error} onRetry={() => void refetch()} />
      </View>
    );
  }
  if (data.note === null) return <Redirect href="/tutor" />;
  return (
    <PlainPage title={NOTE_TITLE} parent="/tutor">
      {data.note ? (
        <>
          <Text className="text-soft">
            The tutor writes this from your chats and reads it when you start a
            new one.
          </Text>
          <View className="rounded-[18px] border border-line bg-card p-4">
            <Text className="text-lg leading-7">{data.note}</Text>
          </View>
          <Problem>{clear.error ? messageFor(clear.error) : ""}</Problem>
          <Button
            look="outline"
            loading={clear.isPending}
            onPress={() => {
              if (isSure) clear.mutate();
              setIsSure(!isSure);
            }}
          >
            {isSure ? "Yes, clear it" : "Clear this"}
          </Button>
        </>
      ) : (
        <Text className="text-lg leading-7">
          Nothing yet. The tutor writes it down here when it learns what you
          know well and what helps you.
        </Text>
      )}
    </PlainPage>
  );
}
