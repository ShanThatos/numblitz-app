import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  getPrint,
  PrintedTest,
  PrintSummary,
  testCode,
  useMakePrint,
  usePrints,
} from "~/api/prints";
import { messageFor } from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import { SignInChoices } from "~/components/screens/profile/SignInChoices";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { PlainPage } from "~/components/ui/PlainPage";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import { download } from "~/lib/print/download";
import { day, LEVELS } from "~/lib/tournament";
import { Link } from "expo-router";
import { Platform, View } from "react-native";

const FILES = [
  { part: "test", label: "Test" },
  { part: "key", label: "Key and solutions" },
  { part: "all", label: "All in one" },
] as const;
type Part = (typeof FILES)[number]["part"];

const makePdf = async (part: Part, test: PrintedTest) => {
  // Only this page needs the font for paper, so others don't load it.
  const { printAll, printKey, printTest } = await import("~/lib/print/test");
  return { test: printTest, key: printKey, all: printAll }[part](test);
};

const PrintCard = ({ print }: { print: PrintSummary }) => {
  const save = useMutation({
    mutationFn: async (part: Part) => {
      const pdf = await makePdf(part, await getPrint(print.id));
      const name = `number-sense-${print.level}-${testCode(print)}`;
      download(part === "test" ? name : `${name}-${part}`, pdf);
    },
  });
  return (
    <View className="gap-3 rounded-[18px] border border-line bg-card px-4 py-3.5">
      <View>
        <Text className="text-[19px] font-semibold">{LEVELS[print.level]}</Text>
        <Text className="text-[15px] text-soft">
          {testCode(print)}, {day(print.created_at)}
        </Text>
      </View>
      <View className="flex-row flex-wrap gap-2">
        {FILES.map(({ part, label }) => (
          <Button
            key={part}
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
        ))}
      </View>
      <Problem>{save.error ? messageFor(save.error) : ""}</Problem>
    </View>
  );
};

const Prints = () => {
  const { data, isError, refetch } = usePrints();
  const make = useMakePrint();
  const [level, setLevel] = useState<PrintSummary["level"]>();

  if (!data) return <Loading failed={isError} onRetry={() => void refetch()} />;

  const { tests, left, locked } = data;
  const maker = locked ? (
    <View className="gap-3 rounded-[18px] border-2 border-fg bg-pale px-4 py-3.5">
      <Text className="leading-6">
        Making new tests is part of the membership. You can still print the ones
        you made.
      </Text>
      <Link href="/membership" className="self-start py-1">
        <Text className="underline font-semibold">About the membership</Text>
      </Link>
    </View>
  ) : (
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
    </>
  );
  return (
    <>
      {maker}
      {tests.map((print) => (
        <PrintCard key={print.id} print={print} />
      ))}
    </>
  );
};

/** Made-up questions, so that anyone can see a test before signing in. */
const Sample = () => {
  const save = useMutation({
    mutationFn: async () => {
      const { default: sample } = await import("~/lib/print/sample.json");
      const pdf = await makePdf("all", sample as unknown as PrintedTest);
      download("number-sense-sample", pdf);
    },
  });
  return (
    <>
      <Button
        look="outline"
        loading={save.isPending}
        disabled={save.isPending}
        onPress={() => {
          save.mutate();
        }}
      >
        Download a sample test
      </Button>
      <Problem>{save.error ? messageFor(save.error) : ""}</Problem>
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
        80 problems for 10 minutes, on both sides of one sheet of paper, and
        comes with an answer key and solutions.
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
          <Sample />
          <Text className="text-lg leading-7">
            Sign in to make your own, so that you can find them again.
          </Text>
          <SignInChoices to="/teachers" />
          <PrivacyLink />
        </>
      )}
      <Text className="text-lg leading-7">
        Students can also compete online on Saturdays. A parent signs each
        student up.{" "}
        <Link href="/tournament" className="underline">
          See the competitions
        </Link>
      </Text>
    </PlainPage>
  );
}
