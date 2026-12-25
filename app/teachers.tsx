import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { getPrint, PrintSummary, useMakePrint, usePrints } from "~/api/prints";
import { messageFor } from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import { SignInChoices } from "~/components/screens/profile/SignInChoices";
import { Problem } from "~/components/screens/tournament/Problem";
import { TestCard } from "~/components/screens/tournament/TestCard";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { PlainPage } from "~/components/ui/PlainPage";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import { download } from "~/lib/print/download";
import { printKey, printTest, testCode } from "~/lib/print/test";
import { day, LEVELS } from "~/lib/tournament";
import { Platform, View } from "react-native";

const PrintCard = ({ print }: { print: PrintSummary }) => {
  const save = useMutation({
    mutationFn: async (part: "test" | "key") => {
      const test = await getPrint(print.id);
      const name = `number-sense-${print.level}-${testCode(print)}`;
      if (part === "key") download(`${name}-key`, printKey(test));
      else download(name, printTest(test));
    },
  });
  const button = (part: "test" | "key", label: string) => (
    <Button
      small
      look={part === "test" ? "strong" : "outline"}
      loading={save.isPending && save.variables === part}
      disabled={save.isPending}
      aria-label={`${label} ${testCode(print)}`}
      onPress={() => {
        save.mutate(part);
      }}
    >
      {label}
    </Button>
  );
  return (
    <View className="gap-2">
      <TestCard
        title={LEVELS[print.level]}
        note={`${testCode(print)}, ${day(print.created_at)}`}
      >
        {button("test", "Test")}
        {button("key", "Key")}
      </TestCard>
      <Problem>{save.error ? messageFor(save.error) : ""}</Problem>
    </View>
  );
};

const Prints = () => {
  const { data, isError, refetch } = usePrints();
  const make = useMakePrint();
  const [level, setLevel] = useState<PrintSummary["level"]>();

  if (!data) return <Loading failed={isError} onRetry={() => void refetch()} />;

  const { tests, left } = data;
  return (
    <>
      <View className="gap-3">
        {(["elementary", "middle"] as const).map((x) => (
          <Button
            key={x}
            look={x === "elementary" ? "strong" : "outline"}
            loading={make.isPending && level === x}
            disabled={make.isPending || !left}
            onPress={() => {
              setLevel(x);
              make.mutate(x);
            }}
          >
            {x === "elementary"
              ? "Make an elementary test"
              : "Make a middle school test"}
          </Button>
        ))}
      </View>
      <Text className="text-center text-[15px] text-soft">
        {left
          ? `${left.toString()} of 10 left this month`
          : "You made all 10 for this month. You can make more next month."}
      </Text>
      <Problem>{make.error ? messageFor(make.error) : ""}</Problem>
      {tests.map((print) => (
        <PrintCard key={print.id} print={print} />
      ))}
    </>
  );
};

/** For teachers and math club sponsors, or anyone who practices on paper. */
export default function TeachersScreen() {
  const { session, loading } = useSession();
  return (
    <PlainPage title="Number sense tests to print" parent="/">
      <Text className="text-lg leading-7">
        Make a new test for your class, math club or practice at home. Each has
        80 problems for 10 minutes, on both sides of one sheet of paper. Its
        answer key is a separate file.
      </Text>
      {Platform.OS !== "web" ? (
        <Text className="text-lg leading-7">
          To make one, open numblitz.shanthatos.dev/teachers on a computer.
        </Text>
      ) : session ? (
        <Prints />
      ) : loading ? (
        <Loading />
      ) : (
        <>
          <Text className="text-lg leading-7">
            Sign in first, so that you can find your tests again.
          </Text>
          <SignInChoices to="/teachers" />
          <PrivacyLink />
        </>
      )}
    </PlainPage>
  );
}
