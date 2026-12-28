import { useState } from "react";
import { useProfile } from "~/api/profile";
import {
  messageFor,
  Registration,
  sendCode,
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
import { Pressable, View } from "react-native";

const Form = ({
  first,
  isSending,
  problem,
  onSend,
}: {
  first: Partial<Registration>;
  isSending: boolean;
  problem: string;
  onSend: (registration: Registration) => void;
}) => {
  const [name, setName] = useState(first.name ?? "");
  const [grade, setGrade] = useState(first.grade);
  const [email, setEmail] = useState(first.email ?? "");
  const [missing, setMissing] = useState<"name" | "grade" | "email">();
  // The account usually knows the student already.
  const [isChanging, setIsChanging] = useState(!first.name || !first.grade);

  const read = (): Registration | null => {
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
      {isChanging ? (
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
      ) : (
        <View className="flex-row items-center gap-3 rounded-[18px] border border-line bg-card px-4 py-3.5">
          <View className="flex-1">
            <Text className="text-xl leading-7 font-bold">{name}</Text>
            <Text className="text-lg text-soft">Grade {grade}</Text>
          </View>
          <Pressable
            role="button"
            aria-label="Change name or grade"
            className="h-11 justify-center active:opacity-60"
            onPress={() => {
              setIsChanging(true);
            }}
          >
            <Text className="underline font-semibold">Change</Text>
          </Pressable>
        </View>
      )}
      <TextField
        label="Parent’s email"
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
      <Text className="leading-6">
        We’ll email a code for the parent’s permission. You only do this once.
      </Text>
      <Problem>
        {missing === "email" ? "Check the email address." : problem}
      </Problem>
      <Button
        loading={isSending}
        onPress={() => {
          const registration = read();
          if (registration) onSend(registration);
        }}
      >
        Email the code
      </Button>
      <PrivacyLink />
    </>
  );
};

/** Apple's "Hide My Email" makes up an address that our emails can't reach. */
const reachable = (email?: string) =>
  email?.endsWith("@privaterelay.appleid.com") ? undefined : email;

/** Registers the student of an account for competitions, with a parent's yes. */
export default function TournamentJoinScreen() {
  const router = useRouter();
  // Shows the form while the competition is hidden. The server still decides.
  const { early } = useLocalSearchParams<{ early?: string }>();
  const { data, isError, refetch } = useTournaments();
  const { session, loading } = useSession();
  const profile = useProfile();
  const [registration, setRegistration] = useState<Registration | null>(null);
  const { sent, setSent, forget } = useSentCode<Registration>("join");
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState("");

  const send = async (to: Registration) => {
    setRegistration(to);
    setIsSending(true);
    setProblem("");
    try {
      setSent({ ...(await sendCode(to)), to });
    } catch (error) {
      setProblem(messageFor(error));
    }
    setIsSending(false);
  };

  if (!session && !loading)
    return <Redirect href="/tournament/sign-in?new=1" />;
  if (sent) {
    const [firstName] = sent.to.name.split(" ");
    return (
      <PlainPage title="Parent’s OK to compete">
        <CodeStep
          to={sent.to}
          id={sent.id}
          action={`Yes, ${firstName} can compete`}
          onEntered={() => {
            forget();
            void refetch();
            router.dismissTo("/tournament");
          }}
          onNewCode={(id) => {
            setSent({ ...sent, id });
          }}
          onChangeEmail={() => {
            setRegistration(sent.to);
            setSent(null);
          }}
        >
          <Text className="text-lg leading-7">
            We sent a new 6-digit code to{" "}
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
  if (!data || loading || profile.isPending) {
    return (
      <View className="flex-1 bg-page">
        <Loading
          parent="/tournament"
          failed={isError || profile.isError}
          onRetry={() => {
            void refetch();
            void profile.refetch();
          }}
        />
      </View>
    );
  }
  const known = profile.data?.data;
  return (
    <PlainPage title="Register for competitions">
      <Form
        first={
          registration ?? {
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
