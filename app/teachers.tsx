import { useState } from "react";
import { useMaySell } from "~/api/membership";
import { usePrints } from "~/api/prints";
import { useSession } from "~/components/contexts/session";
import { ForMembers } from "~/components/screens/membership/ForMembers";
import { CustomQuiz, SampleQuiz } from "~/components/screens/print/CustomQuiz";
import { FullTests, SampleTest } from "~/components/screens/print/FullTests";
import { KindPicker, PrintKind } from "~/components/screens/print/KindPicker";
import { PastPrints } from "~/components/screens/print/PastPrints";
import { QuizChoice } from "~/components/screens/print/QuizPicker";
import { useNewPrint } from "~/components/screens/print/use-new-print";
import { SectionPage } from "~/components/screens/sections/SectionPage";
import { IconButton } from "~/components/ui/IconButton";
import { Loading } from "~/components/ui/Loading";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import useWideScreen from "~/hooks/use-wide-screen";
import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { Platform, View } from "react-native";

const Prints = ({ kind }: { kind: PrintKind }) => {
  const { session, loading } = useSession();
  const { data, isError, refetch } = usePrints();
  const maySell = useMaySell();
  const [quiz, setQuiz] = useState<QuizChoice>({ topics: [], order: "topics" });
  // Here, so that a look at the other kind doesn't lose it.
  const latest = useNewPrint();
  if (loading || (session && !data))
    return <Loading failed={isError} onRetry={() => void refetch()} />;
  const isLocked = data?.locked ?? true;
  const making = {
    isMaking: latest.isMaking,
    error:
      latest.asked &&
      ("topics" in latest.asked ? "quiz" : latest.asked.subject) === kind
        ? latest.error
        : null,
    onMake: latest.make,
  };
  return (
    <>
      {kind !== "quiz" ? (
        isLocked ? (
          <SampleTest key={kind} subject={kind} />
        ) : (
          <FullTests key={kind} subject={kind} {...making} />
        )
      ) : isLocked ? (
        <SampleQuiz />
      ) : (
        <CustomQuiz choice={quiz} onChange={setQuiz} {...making} />
      )}
      {/* Below the free samples, which everyone but members gets. */}
      {isLocked && (maySell || !session) && (
        <ForMembers
          text="New tests and custom quizzes come with a NumBlitz membership."
          to={kind === "number_sense" ? "/teachers" : `/teachers?kind=${kind}`}
          look="quiet"
        />
      )}
      {data && <PastPrints prints={data.prints} latest={latest} />}
    </>
  );
};

/** For teachers and math club sponsors, or anyone who practices on paper. */
export default function TeachersScreen() {
  const { session } = useSession();
  const router = useRouter();
  const goBack = useGoBack("/tests");
  const wide = useWideScreen();
  // In the address, so that a link can open either.
  const { kind: asked } = useLocalSearchParams<{ kind?: string }>();
  const kind: PrintKind =
    asked === "quiz" || asked === "math" ? asked : "number_sense";
  return (
    <SectionPage
      title="Print Tests and Quizzes"
      narrow
      hasAccountButton={false}
      before={
        <IconButton
          icon={ChevronLeft}
          label="Back"
          className="-ml-2"
          onPress={goBack}
        />
      }
    >
      <View className="gap-5">
        <KindPicker
          value={kind}
          onChange={(key) => {
            router.setParams({
              kind: key === "number_sense" ? undefined : key,
            });
          }}
        />
        <Prints kind={kind} />
        {kind !== "quiz" && Platform.OS === "web" && (
          <Text className="text-lg leading-7">
            <Link
              href={
                kind === "math"
                  ? "/general-math-practice-test"
                  : "/number-sense-practice-test"
              }
              className="underline"
            >
              How This Test Works
            </Link>
          </Text>
        )}
        <Text className="text-lg leading-7">
          There’s also a{" "}
          <Link href="/tournament" className="underline">
            virtual competition
          </Link>{" "}
          every week.
        </Text>
        {/* On a phone the footer has it. */}
        {!session && wide && <PrivacyLink />}
      </View>
    </SectionPage>
  );
}
