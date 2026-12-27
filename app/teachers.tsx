import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useMembership } from "~/api/membership";
import {
  PrintedTest,
  PrintFile,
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
import { drawFile } from "~/lib/print/draw";
import { getFile, makeFiles } from "~/lib/print/files";
import { day, LEVELS, SUBJECTS } from "~/lib/tournament";
import { Link } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { DateTime } from "luxon";
import { Platform, View } from "react-native";

const FILES = [
  { file: "test", label: "Test", spoken: "Test" },
  { file: "key", label: "Answer key", spoken: "Answer key and solutions" },
  { file: "all", label: "Combined", spoken: "Combined" },
] as const;

type Kind = Pick<PrintSummary, "subject" | "level">;
const KIND_LEVELS = ["elementary", "middle"] as const;
const KIND_SUBJECTS = ["number_sense", "math"] as const;

const monthOf = (iso: string) => DateTime.fromISO(iso).toFormat("LLLL yyyy");

const kindName = ({ subject, level }: Kind) =>
  `${subject === "math" ? "general-math" : "number-sense"}-${level}`;

const savePdf = (file: PrintFile, test: PrintSummary, pdf: string) => {
  const name = `${kindName(test)}-${testCode(test)}`;
  download(file === "test" ? name : `${name}-${file}`, pdf);
};

/** When and what, and a button for each file. On a phone the buttons go below. */
const PrintRow = ({ print }: { print: PrintSummary }) => {
  const wide = useWideScreen();
  const save = useMutation({
    mutationFn: async (file: PrintFile) => {
      savePdf(file, print, await getFile(print.id, file));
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
          {FILES.map(({ file, label, spoken }) => (
            <Button
              key={file}
              small
              look="outline"
              loading={save.isPending && save.variables === file}
              disabled={save.isPending}
              aria-label={`${spoken} ${testCode(print)}`}
              onPress={() => {
                save.mutate(file);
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

/** A section for each school level, with a button for each type of test. */
const KindButtons = ({
  pending,
  disabled = false,
  labelFor,
  look,
  onPress,
}: {
  pending: Kind | undefined;
  disabled?: boolean;
  labelFor: (subject: string) => string;
  look?: "outline";
  onPress: (kind: Kind) => void;
}) => {
  const wide = useWideScreen();
  return KIND_LEVELS.map((level) => (
    <View key={level} className="gap-2.5">
      <Heading>{LEVELS[level]}</Heading>
      <View className={wide ? "flex-row gap-3" : "gap-2.5"}>
        {KIND_SUBJECTS.map((subject) => {
          const label = labelFor(SUBJECTS[subject]);
          return (
            <Button
              key={subject}
              className={wide ? "flex-1" : ""}
              look={look}
              loading={pending?.subject === subject && pending.level === level}
              disabled={!!pending || disabled}
              aria-label={`${label}, ${LEVELS[level].toLowerCase()}`}
              onPress={() => {
                onPress({ subject, level });
              }}
            >
              {label}
            </Button>
          );
        })}
      </View>
    </View>
  ));
};

/** For members. */
const NewPrints = ({ left }: { left: number }) => {
  const make = useMakePrint();
  const print = useMutation({
    mutationFn: async (kind: Kind) => {
      const test = await make.mutateAsync(kind);
      savePdf("test", test, (await makeFiles(test.id)).test);
    },
  });
  return (
    <View className="gap-5">
      <KindButtons
        pending={print.isPending ? print.variables : undefined}
        disabled={!left}
        labelFor={(subject) => `Print a new ${subject.toLowerCase()} test`}
        onPress={(kind) => {
          print.mutate(kind);
        }}
      />
      <Text className="text-[15px] text-soft">
        {left
          ? `${left.toString()} of 10 new tests left this month`
          : "You printed all 10 new tests for this month. You can still print the ones below again."}
      </Text>
      <Problem>{print.error ? messageFor(print.error) : ""}</Problem>
    </View>
  );
};

const SAMPLES = {
  number_sense: {
    elementary: () => import("~/lib/print/samples/elementary.json"),
    middle: () => import("~/lib/print/samples/middle.json"),
  },
  math: {
    elementary: () => import("~/lib/print/samples/elementary-math.json"),
    middle: () => import("~/lib/print/samples/math.json"),
  },
};

/** One ready-made test of each kind, the same for everyone. */
const Samples = () => {
  const save = useMutation({
    mutationFn: async ({ subject, level }: Kind) => {
      const { default: sample } = await SAMPLES[subject][level]();
      const pdf = await drawFile("all", sample as unknown as PrintedTest);
      download(`${kindName({ subject, level })}-sample`, pdf);
    },
  });
  return (
    <View className="gap-5">
      <KindButtons
        pending={save.isPending ? save.variables : undefined}
        look="outline"
        labelFor={(subject) => `${subject} sample`}
        onPress={(kind) => {
          save.mutate(kind);
        }}
      />
      <Problem>{save.error ? messageFor(save.error) : ""}</Problem>
    </View>
  );
};

/** What everyone but members sees. */
const ForMembers = () => {
  const { session } = useSession();
  const { data: membership } = useMembership();
  return (
    <>
      <Samples />
      <View className="gap-3">
        <Text className="text-lg leading-7">
          {session
            ? "Printing new tests is for members."
            : "Printing new tests is for members. Sign in if you are one."}
        </Text>
        <Link href="/membership" className="self-start py-1">
          <Text className="underline font-semibold">
            {/* Nobody can pay until the membership is on, but codes work. */}
            {membership?.is_on
              ? "About the membership"
              : "Have a membership code?"}
          </Text>
        </Link>
        {!session && <SignInChoices to="/teachers" />}
      </View>
    </>
  );
};

const Prints = () => {
  const { data, isError, refetch } = usePrints();
  if (!data) return <Loading failed={isError} onRetry={() => void refetch()} />;
  const { tests, left, locked } = data;
  return (
    <>
      {locked ? <ForMembers /> : <NewPrints left={left} />}
      {tests.length > 0 && <PastPrints tests={tests} />}
    </>
  );
};

/** For teachers and math club sponsors, or anyone who practices on paper. */
export default function TeachersScreen() {
  const { session, loading } = useSession();
  const goBack = useGoBack("/tests");
  return (
    <SectionPage
      title="Print tests"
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
          Every test comes with an answer key and solutions.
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
          <ForMembers />
        )}
        <Text className="text-lg leading-7">
          There’s also a{" "}
          <Link href="/tournament" className="underline">
            virtual competition
          </Link>{" "}
          every week.
        </Text>
        {!session && <PrivacyLink />}
      </View>
    </SectionPage>
  );
}
