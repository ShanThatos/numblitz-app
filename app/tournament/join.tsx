import { useState } from "react";
import { useProfile } from "~/api/profile";
import {
  messageFor,
  sendCode,
  SignUp,
  useTournaments,
} from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import { StudentFields } from "~/components/screens/student/StudentFields";
import { CodeStep } from "~/components/screens/tournament/CodeStep";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { PlainPage } from "~/components/ui/PlainPage";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import { TextField } from "~/components/ui/TextField";
import useSentCode from "~/hooks/use-sent-code";
import { looksLikeEmail } from "~/lib/tournament";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { View } from "react-native";

const Form = ({
  first,
  isSending,
  problem,
  onSend,
}: {
  first: Partial<SignUp>;
  isSending: boolean;
  problem: string;
  onSend: (signUp: SignUp) => void;
}) => {
  const [name, setName] = useState(first.name ?? "");
  const [grade, setGrade] = useState(first.grade);
  const [email, setEmail] = useState(first.email ?? "");
  const [missing, setMissing] = useState<"name" | "grade" | "email">();

  const read = (): SignUp | null => {
    const hasEmail = looksLikeEmail(email);
    setMissing(
      !name.trim()
        ? "name"
        : !grade
          ? "grade"
          : !hasEmail
            ? "email"
            : undefined,
    );
    return name.trim() && grade && hasEmail
      ? { name: name.trim(), grade, email: email.trim() }
      : null;
  };
  return (
    <>
      <StudentFields
        name={name}
        grade={grade}
        missing={missing === "email" ? undefined : missing}
        onChangeName={(name) => {
          setName(name);
          setMissing(undefined);
        }}
        onChangeGrade={(grade) => {
          setGrade(grade);
          setMissing(undefined);
        }}
      />
      <TextField
        label="Your email"
        defaultValue={email}
        onChangeText={(text) => {
          setEmail(text);
          setMissing(undefined);
        }}
        maxLength={200}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
      />
      <Problem>
        {missing === "email" ? "Check your email address." : problem}
      </Problem>
      <Button
        loading={isSending}
        onPress={() => {
          const signUp = read();
          if (signUp) onSend(signUp);
        }}
      >
        Email me a code
      </Button>
      <PrivacyLink />
    </>
  );
};

/** Apple's "Hide My Email" makes up an address that our emails can't reach. */
const reachable = (email?: string) =>
  email?.endsWith("@privaterelay.appleid.com") ? undefined : email;

export default function TournamentJoinScreen() {
  const router = useRouter();
  // Shows the form while the competition is hidden. The server still decides.
  const { early } = useLocalSearchParams<{ early?: string }>();
  const { data, isError, refetch } = useTournaments();
  const { session, loading } = useSession();
  const profile = useProfile();
  const [signUp, setSignUp] = useState<SignUp | null>(null);
  const { sent, setSent, forget } = useSentCode<SignUp>("join");
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState("");
  /** Someone else's name, if the email had a student already. */
  const [other, setOther] = useState<string>();

  const send = async (to: SignUp) => {
    setSignUp(to);
    setIsSending(true);
    setProblem("");
    try {
      setSent({ ...(await sendCode(to)), to });
    } catch (error) {
      setProblem(messageFor(error));
    }
    setIsSending(false);
  };

  if (other) {
    return (
      <PlainPage title={`${other} is already signed up`}>
        <Text className="text-lg leading-7">
          This email already belongs to {other}’s account. Each student needs a
          different email.
        </Text>
        <Button
          onPress={() => {
            router.dismissTo("/tournament");
          }}
        >
          {`Continue as ${other}`}
        </Button>
      </PlainPage>
    );
  }
  if (sent) {
    const [firstName] = sent.to.name.split(" ");
    return (
      <PlainPage title="Check your email">
        <CodeStep
          to={sent.to}
          id={sent.id}
          action={`Yes, ${firstName} can compete`}
          onEntered={(student) => {
            forget();
            const [name] = student?.split(" ") ?? [];
            if (name && name.toLowerCase() !== firstName.toLowerCase())
              setOther(name);
            else router.dismissTo("/tournament");
          }}
          onNewCode={(id) => {
            setSent({ ...sent, id });
          }}
          onChangeEmail={() => {
            setSignUp(sent.to);
            setSent(null);
          }}
        >
          <Text className="text-lg leading-7">
            We sent a 6-digit code to{" "}
            <Text className="text-lg font-bold">{sent.to.email}</Text>. By
            entering it, you confirm that you’re {firstName}’s parent or
            guardian.
          </Text>
        </CodeStep>
      </PlainPage>
    );
  }
  if (data?.student || (data && !data.open && !early))
    return <Redirect href="/tournament" />;
  if (!data || loading || (session && profile.isPending)) {
    return (
      <View className="flex-1 bg-page">
        <Loading
          parent="/tournament"
          failed={isError}
          onRetry={() => void refetch()}
        />
      </View>
    );
  }
  const known = profile.data?.data;
  return (
    <PlainPage title="Sign up your student">
      <Form
        first={
          signUp ?? {
            name: known?.full_name?.trim(),
            grade: known?.grade ?? undefined,
            email: reachable(session?.user.email),
          }
        }
        isSending={isSending}
        problem={problem}
        onSend={(to) => void send(to)}
      />
    </PlainPage>
  );
}
