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
import { day, LEVELS, SUBJECTS } from "~/lib/tournament";
import { Link } from "expo-router";
import { Platform, View } from "react-native";

const FILES = [
  { part: "test", label: "Test" },
  { part: "key", label: "Key and solutions" },
  { part: "all", label: "Combined" },
] as const;
type Part = (typeof FILES)[number]["part"];

type Kind = Pick<PrintSummary, "subject" | "level">;
const KINDS: (Kind & { label: string })[] = [
  {
    subject: "number_sense",
    level: "elementary",
    label: "Print a new elementary number sense test",
  },
  {
    subject: "number_sense",
    level: "middle",
    label: "Print a new middle school number sense test",
  },
  {
    subject: "math",
    level: "middle",
    label: "Print a new middle school general math test",
  },
];

const makePdf = async (part: Part, test: PrintedTest) => {
  // Only this page needs the font for paper, so others don't load it.
  const { printAll, printKey, printTest } = await import("~/lib/print/test");
  return { test: printTest, key: printKey, all: printAll }[part](test);
};

const savePdf = async (part: Part, test: PrintedTest) => {
  const pdf = await makePdf(part, test);
  const kind =
    test.subject === "math" ? "general-math" : `number-sense-${test.level}`;
  const name = `${kind}-${testCode(test)}`;
  download(part === "test" ? name : `${name}-${part}`, pdf);
};

const PrintCard = ({ print }: { print: PrintSummary }) => {
  const save = useMutation({
    mutationFn: async (part: Part) => {
      await savePdf(part, await getPrint(print.id));
    },
  });
  return (
    <View className="gap-3 rounded-[18px] border border-line bg-card px-4 py-3.5">
      <View>
        <Text className="text-[19px] font-semibold">
          {SUBJECTS[print.subject]}, {LEVELS[print.level].toLowerCase()}
        </Text>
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
  const [latest, setLatest] = useState<string>();
  const print = useMutation({
    mutationFn: async (kind: Kind) => {
      await savePdf("test", await make.mutateAsync(kind));
    },
  });

  if (!data) return <Loading failed={isError} onRetry={() => void refetch()} />;

  const { tests, left, locked } = data;
  const maker = locked ? (
    <View className="gap-3 rounded-[18px] border-2 border-fg bg-pale px-4 py-3.5">
      <Text className="leading-6">
        New tests are part of the membership. You can still print the ones
        below.
      </Text>
      <Link href="/membership" className="self-start py-1">
        <Text className="underline font-semibold">About the membership</Text>
      </Link>
    </View>
  ) : (
    <>
      <View className="gap-3">
        {KINDS.map(({ label, ...kind }) => (
          <Button
            key={label}
            look="outline"
            loading={print.isPending && latest === label}
            disabled={print.isPending || !left}
            onPress={() => {
              setLatest(label);
              print.mutate(kind);
            }}
          >
            {label}
          </Button>
        ))}
      </View>
      <Text className="text-center text-[15px] text-soft">
        {left
          ? `${left.toString()} of 10 left this month`
          : "You printed all 10 new tests for this month. You can still print the ones below again."}
      </Text>
      <Problem>{print.error ? messageFor(print.error) : ""}</Problem>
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
    <PlainPage title="Print new tests" parent="/tests">
      <Text className="text-lg leading-7">
        New problems every time, with an answer key and solutions.
      </Text>
      {Platform.OS !== "web" ? (
        <Text className="text-lg leading-7">
          To print one, open numblitz.app/teachers on a computer.
        </Text>
      ) : session ? (
        <Prints />
      ) : loading ? (
        <Loading />
      ) : (
        <>
          <Sample />
          <Text className="text-lg leading-7">
            Sign in to print new ones and find them again later.
          </Text>
          <SignInChoices to="/teachers" />
          <PrivacyLink />
        </>
      )}
      <Text className="text-lg leading-7">
        There is also a{" "}
        <Link href="/tournament" className="underline">
          live online competition
        </Link>{" "}
        every Saturday.
      </Text>
    </PlainPage>
  );
}
