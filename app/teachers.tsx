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
import { SectionPage } from "~/components/screens/sections/SectionPage";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { Loading } from "~/components/ui/Loading";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import useWideScreen from "~/hooks/use-wide-screen";
import { download } from "~/lib/print/download";
import { day, LEVELS, SUBJECTS } from "~/lib/tournament";
import { Link } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { DateTime } from "luxon";
import { Platform, View } from "react-native";

const FILES = [
  { part: "test", label: "Test", spoken: "Test" },
  { part: "key", label: "Answer key", spoken: "Answer key and solutions" },
  { part: "all", label: "Combined", spoken: "Combined" },
] as const;
type Part = (typeof FILES)[number]["part"];

type Kind = Pick<PrintSummary, "subject" | "level">;
const KINDS = {
  number_sense: ["elementary", "middle"],
  math: ["middle"],
} as const;

const monthOf = (iso: string) => DateTime.fromISO(iso).toFormat("LLLL yyyy");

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

/** When and what, and a button for each file. On a phone the buttons go below. */
const PrintRow = ({ print }: { print: PrintSummary }) => {
  const wide = useWideScreen();
  const save = useMutation({
    mutationFn: async (part: Part) => {
      await savePdf(part, await getPrint(print.id));
    },
  });
  return (
    <View className="gap-2 px-4 py-3">
      <View className={wide ? "flex-row items-center gap-3" : "gap-2"}>
        <View className={wide ? "flex-1" : ""}>
          <Text className="text-[17px] font-semibold">
            {day(print.created_at)}
          </Text>
          <Text className="text-[15px] text-soft">
            {LEVELS[print.level]} {SUBJECTS[print.subject].toLowerCase()},{" "}
            <Text className="text-[13px] text-soft">{testCode(print)}</Text>
          </Text>
        </View>
        <View className="flex-row gap-2">
          {FILES.map(({ part, label, spoken }) => (
            <Button
              key={part}
              small
              look="outline"
              loading={save.isPending && save.variables === part}
              disabled={save.isPending}
              aria-label={`${spoken} ${testCode(print)}`}
              onPress={() => {
                save.mutate(part);
              }}
            >
              {label}
            </Button>
          ))}
        </View>
      </View>
      <Problem>{save.error ? messageFor(save.error) : ""}</Problem>
    </View>
  );
};

const PrintRows = ({ tests }: { tests: PrintSummary[] }) => (
  <View className="overflow-hidden rounded-[18px] border border-line bg-card">
    {tests.map((print, i) => (
      <View key={print.id} className={i ? "border-t border-line" : ""}>
        <PrintRow print={print} />
      </View>
    ))}
  </View>
);

const Heading = ({ children }: { children: string }) => (
  <Text role="heading" aria-level={2} className="text-xl font-bold">
    {children}
  </Text>
);

/** The rest stays closed, so that the page never gets long by itself. */
const SHOWN = 5;

const PastPrints = ({ tests }: { tests: PrintSummary[] }) => {
  const [isAll, setIsAll] = useState(false);
  const older = tests.slice(SHOWN);
  const months = [...new Set(older.map((x) => monthOf(x.created_at)))];
  return (
    <View className="gap-2.5">
      <Heading>Your tests</Heading>
      <PrintRows tests={tests.slice(0, SHOWN)} />
      {isAll
        ? months.map((month) => (
            <View key={month} className="gap-2.5 pt-3">
              <Text role="heading" aria-level={3} className="font-semibold">
                {month}
              </Text>
              <PrintRows
                tests={older.filter((x) => monthOf(x.created_at) === month)}
              />
            </View>
          ))
        : older.length > 0 && (
            <Button
              look="outline"
              onPress={() => {
                setIsAll(true);
              }}
            >
              {`Show ${older.length.toString()} older ${older.length === 1 ? "test" : "tests"}`}
            </Button>
          )}
    </View>
  );
};

const Prints = () => {
  const wide = useWideScreen();
  const { data, isError, refetch } = usePrints();
  const make = useMakePrint();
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
    <View className="gap-5">
      {(["number_sense", "math"] as const).map((subject) => (
        <View key={subject} className="gap-2.5">
          <Heading>{SUBJECTS[subject]}</Heading>
          <View className={wide ? "flex-row gap-3" : "gap-2.5"}>
            {KINDS[subject].map((level) => (
              <Button
                key={level}
                className={wide ? "flex-1" : ""}
                loading={
                  print.isPending &&
                  print.variables.subject === subject &&
                  print.variables.level === level
                }
                disabled={print.isPending || !left}
                aria-label={`Print a new ${LEVELS[level].toLowerCase()} ${SUBJECTS[subject].toLowerCase()} test`}
                onPress={() => {
                  print.mutate({ subject, level });
                }}
              >
                {`Print a new ${LEVELS[level].toLowerCase()} test`}
              </Button>
            ))}
            {/* Keeps a single button as wide as the ones above it. */}
            {wide && KINDS[subject].length === 1 && (
              <View className="flex-1 px-4" />
            )}
          </View>
        </View>
      ))}
      <Text className="text-[15px] text-soft">
        {left
          ? `${left.toString()} of 10 left this month`
          : "You printed all 10 new tests for this month. You can still print the ones below again."}
      </Text>
      <Problem>{print.error ? messageFor(print.error) : ""}</Problem>
    </View>
  );
  return (
    <>
      {maker}
      {tests.length > 0 && <PastPrints tests={tests} />}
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
  const goBack = useGoBack("/tests");
  return (
    <SectionPage
      title="Print new tests"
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
      <View className="gap-6">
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
          </>
        )}
        <Text className="text-lg leading-7">
          There’s also a{" "}
          <Link href="/tournament" className="underline">
            virtual competition
          </Link>{" "}
          every Saturday.
        </Text>
        {!session && <PrivacyLink />}
      </View>
    </SectionPage>
  );
}
