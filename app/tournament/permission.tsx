import { useState } from "react";
import { isAuthApiError } from "@supabase/supabase-js";
import {
  forgetStudent,
  TournamentRefusal,
  usePermission,
} from "~/api/tournaments";
import { PlainPage } from "~/components/screens/tournament/PlainPage";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import { supabase } from "~/lib/clients";
import { publicName } from "~/lib/tournament";
import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";

/** This browser may be signed in to the account that was just deleted. */
const signOutIfDeleted = async () => {
  const { error } = await supabase.auth.getUser();
  if (isAuthApiError(error)) await supabase.auth.signOut({ scope: "local" });
};

/** Where the second email to a parent leads. Nobody needs to be signed in here. */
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
          The account is gone, with the name, your email and all results.
        </Text>
      </PlainPage>
    );
  }
  if (error instanceof TournamentRefusal) {
    return (
      <PlainPage title="This link no longer works">
        <Text className="text-lg leading-7">
          What it was for is already deleted.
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
  return (
    <PlainPage title={`${firstName} can compete`}>
      <Text className="text-lg leading-7">
        We save {firstName}’s name, grade, sign-in email, test and practice
        results, and your email. Others see “{publicName(student.name)}”, the
        grade and the score.
      </Text>
      {isSure && (
        <Text role="alert" className="font-semibold">
          This deletes {firstName}’s account and all results for good, quiz
          scores too.
        </Text>
      )}
      {failed && (
        <Text role="alert" className="font-semibold">
          That didn’t work. Try again.
        </Text>
      )}
      <View className="gap-3">
        <Button
          look="outline"
          disabled={isSending}
          onPress={() => {
            if (!isSure) setIsSure(true);
            else
              void send(async () => {
                await forgetStudent(token);
                await signOutIfDeleted();
                setIsDeleted(true);
              });
          }}
        >
          {isSure ? "Yes, delete it" : "Take back and delete"}
        </Button>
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
