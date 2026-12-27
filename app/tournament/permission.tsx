import { useState } from "react";
import { isAuthApiError } from "@supabase/supabase-js";
import {
  forgetStudent,
  TournamentRefusal,
  usePermission,
} from "~/api/tournaments";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { PlainPage } from "~/components/ui/PlainPage";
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
      <PlainPage title="This link doesn’t work">
        <Text className="text-lg leading-7">
          The account may already be deleted. If not, open the link from our
          email again.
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
    <PlainPage title={`Your permission for ${firstName}`}>
      <Text className="text-lg leading-7">
        We save {firstName}’s name and grade, test and practice results, your
        email, and the email used to sign in. Others see “
        {publicName(student.name)}”, the grade and the score.
      </Text>
      <Text className="text-lg leading-7">
        To take back your permission, delete {firstName}’s account. This also
        deletes all results, including quiz scores.
      </Text>
      {isSure && (
        <Text role="alert" className="font-semibold">
          Are you sure? You can’t undo this.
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
          {isSure ? "Yes, delete it" : `Delete ${firstName}’s account`}
        </Button>
        {isSure && (
          <Button
            disabled={isSending}
            onPress={() => {
              setIsSure(false);
            }}
          >
            Keep account
          </Button>
        )}
      </View>
      <PrivacyLink />
    </PlainPage>
  );
}
