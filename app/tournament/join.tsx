import { useCallback, useEffect, useState } from "react";
import {
  askParentAgain,
  SignUp,
  signUpStudent,
  TournamentRefusal,
  TournamentStudent,
  useTournaments,
} from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import AppleSignInButton from "~/components/screens/profile/AppleSignInButton";
import GoogleSignInButton from "~/components/screens/profile/GoogleSignInButton";
import { PlainPage } from "~/components/screens/tournament/PlainPage";
import { PrivacyLink } from "~/components/screens/tournament/PrivacyLink";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { Text } from "~/components/ui/Text";
import { TextField } from "~/components/ui/TextField";
import { keepSignUp, takeKeptSignUp } from "~/lib/tournament/keptSignUp";
import { cn } from "~/lib/utils";
import { Redirect } from "expo-router";
import { Pressable, View } from "react-native";

const GRADES = [1, 2, 3, 4, 5, 6, 7, 8];

const messageFor = (error: unknown) =>
  error instanceof TournamentRefusal
    ? `${error.message}.`
    : "That didn’t work. Check your internet connection and try again.";

const Problem = ({ children }: { children: string }) =>
  children ? (
    <Text role="alert" className="font-semibold">
      {children}
    </Text>
  ) : null;

const Form = ({
  first,
  isSignedIn,
  isSending,
  problem,
  onSend,
}: {
  first: SignUp | null;
  isSignedIn: boolean;
  isSending: boolean;
  problem: string;
  onSend: (signUp: SignUp) => void;
}) => {
  const [name, setName] = useState(first?.name ?? "");
  const [grade, setGrade] = useState(first?.grade);
  const [email, setEmail] = useState(first?.email ?? "");
  const [missing, setMissing] = useState("");

  const read = (): SignUp | null => {
    const hasEmail = /^\S+@\S+\.\S+$/.test(email.trim());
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
  /** Signing in may load another page. The form is sent after that. */
  const prepare = async () => {
    const signUp = read();
    if (signUp) await keepSignUp(signUp);
    return !!signUp;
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
      {isSignedIn ? (
        <Button
          loading={isSending}
          onPress={() => {
            const signUp = read();
            if (signUp) onSend(signUp);
          }}
        >
          Sign up
        </Button>
      ) : (
        <View className="gap-3 pt-1">
          <Text>Sign in with the account your child will use.</Text>
          <GoogleSignInButton prepare={prepare} />
          <AppleSignInButton prepare={prepare} />
        </View>
      )}
      <PrivacyLink />
    </>
  );
};

/** Until the parent answers the email. */
const Waiting = ({
  student,
  onChange,
}: {
  student: TournamentStudent;
  onChange: () => void;
}) => {
  const [isSending, setIsSending] = useState(false);
  const [result, setResult] = useState("");
  const send = async () => {
    setIsSending(true);
    try {
      await askParentAgain();
      setResult("Sent.");
    } catch (error) {
      setResult(messageFor(error));
    }
    setIsSending(false);
  };
  return (
    <>
      <Text className="text-lg leading-7">
        We sent an email to{" "}
        <Text className="text-lg font-bold">{student.email}</Text>. Say yes in
        it, and {student.name.split(" ")[0]} can play.
      </Text>
      <Problem>{result}</Problem>
      <View className="gap-3">
        <Button look="outline" loading={isSending} onPress={() => void send()}>
          Send it again
        </Button>
        <Button look="outline" onPress={onChange}>
          Change the email
        </Button>
      </View>
    </>
  );
};

export default function TournamentJoinScreen() {
  const { session, loading } = useSession();
  const { data, isError, refetch } = useTournaments();
  const [draft, setDraft] = useState<SignUp | null>(null);
  const [isChanging, setIsChanging] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState("");
  const userId = session?.user.id;

  const send = useCallback(
    async (signUp: SignUp) => {
      setDraft(signUp);
      setIsSending(true);
      setProblem("");
      try {
        await signUpStudent(signUp);
        await refetch();
        setIsChanging(false);
      } catch (error) {
        setProblem(messageFor(error));
        // The account may have a student already.
        await refetch();
      }
      setIsSending(false);
    },
    [refetch],
  );

  // The form that was filled in before signing in.
  const [isReady, setIsReady] = useState(false);
  useEffect(() => {
    if (loading) return;
    void (async () => {
      const kept = userId ? await takeKeptSignUp() : null;
      if (kept) await send(kept);
      setIsReady(true);
    })();
  }, [loading, send, userId]);

  const student = data?.student;
  if (student?.agreed || (data && !data.open && !student))
    return <Redirect href="/tournament" />;
  if (!data || !isReady) {
    return (
      <View className="flex-1 bg-page">
        <Loading failed={isError} onRetry={() => void refetch()} />
      </View>
    );
  }
  if (student && !isChanging && !problem) {
    return (
      <PlainPage title="One step left">
        <Waiting
          student={student}
          onChange={() => {
            setDraft(student);
            setIsChanging(true);
          }}
        />
      </PlainPage>
    );
  }
  return (
    <PlainPage title="Sign up your child">
      <Form
        first={draft}
        isSignedIn={!!session}
        isSending={isSending}
        problem={problem}
        onSend={(signUp) => void send(signUp)}
      />
    </PlainPage>
  );
}
