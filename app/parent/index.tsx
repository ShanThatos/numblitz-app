import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { sendParentsLink, useParentsPage } from "~/api/parent";
import { messageFor, TournamentRefusal } from "~/api/tournaments";
import { ParentPage } from "~/components/screens/parent/ParentPage";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { PlainPage } from "~/components/ui/PlainPage";
import { Text } from "~/components/ui/Text";
import { TextField } from "~/components/ui/TextField";
import { looksLikeEmail } from "~/lib/tournament";
import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";

const Sent = () => (
  <PlainPage title="Check Your Email" parent="/">
    <Text className="text-lg leading-7">
      If a student on NumBlitz has you as their parent, your new link is on its
      way. It works for 48 hours.
    </Text>
  </PlainPage>
);

/** An old link still knows whose it was, so it takes one press to get a new one. */
const OldLink = ({ link }: { link: string }) => {
  const send = useMutation({ mutationFn: () => sendParentsLink({ link }) });
  if (send.isSuccess) return <Sent />;
  return (
    <PlainPage title="Get a New Link" parent="/">
      <Text className="text-lg leading-7">
        To keep your parent page private, each link works for 48 hours. We’ll
        send a new one to the same email address.
      </Text>
      <Problem>{send.error ? messageFor(send.error) : ""}</Problem>
      <Button
        loading={send.isPending}
        onPress={() => {
          send.mutate();
        }}
      >
        Email Me a New Link
      </Button>
    </PlainPage>
  );
};

const AskForLink = () => {
  const [email, setEmail] = useState("");
  const [isWrong, setIsWrong] = useState(false);
  const send = useMutation({
    mutationFn: () => sendParentsLink({ email: email.trim() }),
  });
  const press = () => {
    if (looksLikeEmail(email)) send.mutate();
    else setIsWrong(true);
  };
  if (send.isSuccess) return <Sent />;
  return (
    <PlainPage title="Your Parent Page" parent="/">
      <Text className="text-lg leading-7">
        See your student’s progress, and decide about the tutor and the account.
        We’ll email you a link, so you need no password.
      </Text>
      <TextField
        label="Parent’s Email"
        onChangeText={(text) => {
          setEmail(text);
          setIsWrong(false);
        }}
        onSubmitEditing={press}
        maxLength={200}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
      />
      <Problem>
        {isWrong
          ? "Check the email address."
          : send.error
            ? messageFor(send.error)
            : ""}
      </Problem>
      <Button loading={send.isPending} onPress={press}>
        Email Me a Link
      </Button>
    </PlainPage>
  );
};

/** For parents, who have no account of their own (the owner's wish). A link from our email opens it. */
export default function ParentScreen() {
  const { link } = useLocalSearchParams<{ link?: string }>();
  const { data, error, refetch } = useParentsPage(link);
  if (!link) return <AskForLink />;
  if (data) return <ParentPage link={link} page={data} />;
  if (error instanceof TournamentRefusal)
    return error.status === 410 ? <OldLink link={link} /> : <AskForLink />;
  return (
    <View className="flex-1 bg-page">
      <Loading failed={!!error} onRetry={() => void refetch()} />
    </View>
  );
}
