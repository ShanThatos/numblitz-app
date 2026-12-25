import { useState } from "react";
import {
  messageFor,
  sendCode,
  SignUp,
  useTournaments,
} from "~/api/tournaments";
import { CodeStep } from "~/components/screens/tournament/CodeStep";
import { PlainPage } from "~/components/screens/tournament/PlainPage";
import { PrivacyLink } from "~/components/screens/tournament/PrivacyLink";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { Text } from "~/components/ui/Text";
import { TextField } from "~/components/ui/TextField";
import { looksLikeEmail } from "~/lib/tournament";
import { cn } from "~/lib/utils";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, View } from "react-native";

const GRADES = [1, 2, 3, 4, 5, 6, 7, 8];

const Form = ({
  first,
  isSending,
  problem,
  onSend,
}: {
  first: SignUp | null;
  isSending: boolean;
  problem: string;
  onSend: (signUp: SignUp) => void;
}) => {
  const [name, setName] = useState(first?.name ?? "");
  const [grade, setGrade] = useState(first?.grade);
  const [email, setEmail] = useState(first?.email ?? "");
  const [missing, setMissing] = useState("");

  const read = (): SignUp | null => {
    const hasEmail = looksLikeEmail(email);
    setMissing(
      !name.trim()
        ? "Add your child’s name."
        : !grade
          ? "Pick a grade."
          : !hasEmail
            ? "Check your email address."
            : "",
    );
    return name.trim() && grade && hasEmail
      ? { name: name.trim(), grade, email: email.trim() }
      : null;
  };
  return (
    <>
      <TextField
        label="Child’s name"
        // Not `value`: on iOS that can lose letters that are typed quickly.
        defaultValue={name}
        onChangeText={(text) => {
          setName(text);
          setMissing("");
        }}
        maxLength={40}
        autoCapitalize="words"
        autoCorrect={false}
        autoComplete="off"
      />
      <View className="gap-1.5">
        <Text className="text-[17px] font-semibold">Grade</Text>
        <View role="radiogroup" aria-label="Grade" className="flex-row gap-1.5">
          {GRADES.map((value) => (
            <Pressable
              key={value}
              role="radio"
              aria-checked={grade === value}
              onPress={() => {
                setGrade(value);
                setMissing("");
              }}
              className={cn(
                "h-12 flex-1 items-center justify-center rounded-xl border active:opacity-70",
                grade === value
                  ? "border-strong bg-strong"
                  : "border-line bg-card",
              )}
            >
              <Text
                className={cn(
                  "text-[17px] font-semibold",
                  grade === value && "text-onstrong",
                )}
              >
                {value}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      <TextField
        label="Your email"
        defaultValue={email}
        onChangeText={(text) => {
          setEmail(text);
          setMissing("");
        }}
        maxLength={200}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
      />
      <Problem>{missing || problem}</Problem>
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

export default function TournamentJoinScreen() {
  const router = useRouter();
  // Shows the form while the competition is hidden. The server still decides.
  const { early } = useLocalSearchParams<{ early?: string }>();
  const { data, isError, refetch } = useTournaments();
  const [signUp, setSignUp] = useState<SignUp | null>(null);
  const [codeId, setCodeId] = useState<string>();
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState("");
  /** Someone else's name, if the email had a student already. */
  const [other, setOther] = useState<string>();

  const send = async (to: SignUp) => {
    setSignUp(to);
    setIsSending(true);
    setProblem("");
    try {
      setCodeId((await sendCode(to)).id);
    } catch (error) {
      setProblem(messageFor(error));
    }
    setIsSending(false);
  };

  if (other) {
    return (
      <PlainPage title={`${other} is already signed up`}>
        <Text className="text-lg leading-7">
          This email is for {other}. Another child needs their own email.
        </Text>
        <Button
          onPress={() => {
            router.dismissTo("/tournament");
          }}
        >
          {`Go on as ${other}`}
        </Button>
      </PlainPage>
    );
  }
  if (signUp && codeId) {
    const [firstName] = signUp.name.split(" ");
    return (
      <PlainPage title="Check your email">
        <CodeStep
          to={signUp}
          id={codeId}
          action={`Yes, ${firstName} can compete`}
          onEntered={(student) => {
            const [name] = student?.split(" ") ?? [];
            if (name && name.toLowerCase() !== firstName.toLowerCase())
              setOther(name);
            else router.dismissTo("/tournament");
          }}
          onNewCode={setCodeId}
          onChangeEmail={() => {
            setCodeId(undefined);
          }}
        >
          <Text className="text-lg leading-7">
            We sent a 6-digit code to{" "}
            <Text className="text-lg font-bold">{signUp.email}</Text>. Entering
            it says that you’re {firstName}’s parent or guardian.
          </Text>
        </CodeStep>
      </PlainPage>
    );
  }
  if (data?.student || (data && !data.open && !early))
    return <Redirect href="/tournament" />;
  if (!data) {
    return (
      <View className="flex-1 bg-page">
        <Loading failed={isError} onRetry={() => void refetch()} />
      </View>
    );
  }
  return (
    <PlainPage title="Sign up your child">
      <Form
        first={signUp}
        isSending={isSending}
        problem={problem}
        onSend={(to) => void send(to)}
      />
    </PlainPage>
  );
}
