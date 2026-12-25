import { useState } from "react";
import {
  forgetStudent,
  givePermission,
  TournamentRefusal,
  usePermission,
} from "~/api/tournaments";
import { PlainPage } from "~/components/screens/tournament/PlainPage";
import { PrivacyLink } from "~/components/screens/tournament/PrivacyLink";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { Text } from "~/components/ui/Text";
import { publicName } from "~/lib/tournament";
import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";

/** Where the email to a parent leads. Nobody needs to be signed in here. */
export default function TournamentPermissionScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const { data: student, error, refetch } = usePermission(token);
  const [isSending, setIsSending] = useState(false);
  const [isSure, setIsSure] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);
  const [failed, setFailed] = useState(false);

  const send = async (request: () => Promise<unknown>) => {
    setIsSending(true);
    setFailed(false);
    try {
      await request();
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
    setIsSending(false);
  };

  if (isDeleted) {
    return (
      <PlainPage title="Deleted">
        <Text className="text-lg leading-7">
          The name, your email and the test results are gone. To delete the
          sign-in account too, sign in and open My scores.
        </Text>
      </PlainPage>
    );
  }
  if (error instanceof TournamentRefusal) {
    return (
      <PlainPage title="This link no longer works">
        <Text className="text-lg leading-7">
          Use the newest email from us, or sign up again.
        </Text>
      </PlainPage>
    );
  }
  if (!student) {
    return (
      <View className="flex-1 bg-page">
        <Loading failed={!!error} onRetry={() => void refetch()} />
      </View>
    );
  }

  const [firstName] = student.name.split(" ");
  const remove = (
    <Button
      look="outline"
      disabled={isSending}
      onPress={() => {
        if (!isSure) setIsSure(true);
        else
          void send(async () => {
            await forgetStudent(token);
            setIsDeleted(true);
          });
      }}
    >
      {isSure
        ? "Yes, delete it"
        : student.agreed
          ? "Take back and delete"
          : "No, delete it"}
    </Button>
  );
  return (
    <PlainPage
      title={
        student.agreed ? `${firstName} can play` : `Can ${firstName} play?`
      }
    >
      <Text className="text-lg leading-7">
        We save {firstName}’s name, grade, sign-in email and test results, and
        your email. Others see “{publicName(student.name)}”, the grade and the
        score.
      </Text>
      {isSure && (
        <Text role="alert" className="font-semibold">
          This deletes {firstName}’s name and tournament results for good.
        </Text>
      )}
      {failed && (
        <Text role="alert" className="font-semibold">
          That didn’t work. Try again.
        </Text>
      )}
      <View className="gap-3">
        {!student.agreed && !isSure && (
          <Button
            disabled={isSending}
            onPress={() =>
              void send(async () => {
                await givePermission(token);
                await refetch();
              })
            }
          >
            Yes, I’m the parent or guardian
          </Button>
        )}
        {remove}
        {isSure && (
          <Button
            disabled={isSending}
            onPress={() => {
              setIsSure(false);
            }}
          >
            Keep it
          </Button>
        )}
      </View>
      <PrivacyLink />
    </PlainPage>
  );
}
