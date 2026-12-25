import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { getPrint, PrintSummary, useMakePrint, usePrints } from "~/api/prints";
import { messageFor, TournamentRefusal } from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import { Problem } from "~/components/screens/tournament/Problem";
import { TestCard } from "~/components/screens/tournament/TestCard";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { PlainPage } from "~/components/ui/PlainPage";
import { Text } from "~/components/ui/Text";
import { download } from "~/lib/print/download";
import { printKey, printTest, testCode } from "~/lib/print/test";
import { day, LEVELS } from "~/lib/tournament";
import { useRouter } from "expo-router";
import { Platform, View } from "react-native";

const TITLE = "Tests to print";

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
  const { data: tests, error, refetch } = usePrints();
  const make = useMakePrint();
  const [level, setLevel] = useState<PrintSummary["level"]>();

  if (error instanceof TournamentRefusal && error.status === 403)
    return <Text className="text-lg leading-7">This page isn’t open yet.</Text>;
  if (!tests)
    return <Loading failed={!!error} onRetry={() => void refetch()} />;

  return (
    <>
      <Text className="text-lg leading-7">
        Each test has 80 new problems for 10 minutes, on both sides of one sheet
        of paper. Its answer key is a separate file.
      </Text>
      <View className="gap-3">
        {(["elementary", "middle"] as const).map((x) => (
          <Button
            key={x}
            look={x === "elementary" ? "strong" : "outline"}
            loading={make.isPending && level === x}
            disabled={make.isPending}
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
      <Problem>{make.error ? messageFor(make.error) : ""}</Problem>
      {tests.map((print) => (
        <PrintCard key={print.id} print={print} />
      ))}
    </>
  );
};

/** For teachers and math club sponsors. Nothing links here until the owner opens it. */
export default function TeachersScreen() {
  const router = useRouter();
  const { session, loading } = useSession();
  return (
    <PlainPage title={TITLE} parent="/">
      {Platform.OS !== "web" ? (
        <Text className="text-lg leading-7">
          Open numblitz.shanthatos.dev/teachers on a computer to print tests.
        </Text>
      ) : session ? (
        <Prints />
      ) : loading ? (
        <Loading />
      ) : (
        <>
          <Text className="text-lg leading-7">Sign in to make tests.</Text>
          <Button
            onPress={() => {
              router.push("/profile");
            }}
          >
            Sign in
          </Button>
        </>
      )}
    </PlainPage>
  );
}
