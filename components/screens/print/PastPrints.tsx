import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  filesOf,
  PrintFile,
  PrintSummary,
  testCode,
  useDeletePrint,
} from "~/api/prints";
import { messageFor } from "~/api/tournaments";
import { TrickSummary, useTricks } from "~/api/tricks";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { Text } from "~/components/ui/Text";
import { getFile } from "~/lib/print/files";
import { topicsLine } from "~/lib/print/topicsLine";
import { useColors } from "~/lib/theme";
import { day, LEVELS, SUBJECTS } from "~/lib/tournament";
import { Trash2 } from "lucide-react-native";
import { DateTime } from "luxon";
import { View } from "react-native";
import { savePdf } from "./save";

const FILE_NAMES = {
  test: { test: "Test", key: "Answers & solutions", all: "Combined" },
  quiz: {
    test: "Quiz",
    lessons: "Explanations",
    key: "Answers",
    all: "Combined",
  },
};

const FULL_LENGTHS = { number_sense: 80, math: 50 };

const monthOf = (iso: string) => DateTime.fromISO(iso).toFormat("LLLL yyyy");

/** Such as "Middle school number sense". */
const nameOf = (print: PrintSummary, tricks: TrickSummary[] | undefined) => {
  if (print.subject !== "worksheet")
    return `${LEVELS[print.level]} ${SUBJECTS[print.subject].toLowerCase()}`;
  const titles = print.topics.flatMap(
    ({ name }) => tricks?.find((trick) => trick.name === name)?.title ?? [],
  );
  return topicsLine(titles) || "Custom quiz";
};

/** Such as "40 problems", or nothing for a whole test. */
const lengthOf = ({ subject, length }: PrintSummary) =>
  !length || (subject !== "worksheet" && length === FULL_LENGTHS[subject])
    ? ""
    : `${length.toString()} ${length === 1 ? "problem" : "problems"}`;

/** When and what, and a button for each file. */
const PrintRow = ({ print }: { print: PrintSummary }) => {
  const colors = useColors();
  const { data: tricks } = useTricks();
  const [isAsking, setIsAsking] = useState(false);
  const remove = useDeletePrint();
  const save = useMutation({
    mutationFn: async (file: PrintFile) => {
      savePdf(file, print, await getFile(print.id, file));
    },
  });
  const code = testCode(print);
  const kind = print.subject === "worksheet" ? "quiz" : "test";
  const names: Partial<Record<PrintFile, string>> = FILE_NAMES[kind];
  const error = save.error ?? remove.error;
  return (
    <View className="gap-2 py-3 pl-4 pr-3">
      <View className="flex-row items-start gap-2">
        <View className="flex-1">
          <Text className="text-[17px] font-semibold">
            {nameOf(print, tricks)}
          </Text>
          <Text className="text-[15px] text-soft">
            {[day(print.created_at), lengthOf(print), code]
              .filter(Boolean)
              .join(", ")}
          </Text>
        </View>
        <IconButton
          icon={Trash2}
          label={`Delete ${kind} ${code}`}
          color={colors.soft}
          className="-mr-1 -mt-1.5"
          onPress={() => {
            setIsAsking(!isAsking);
          }}
        />
      </View>
      {isAsking ? (
        <View className="gap-2">
          <Text>{`Delete this ${kind} and its PDFs? You can’t undo this.`}</Text>
          <View className="flex-row gap-2">
            <Button
              small
              look="danger"
              loading={remove.isPending}
              onPress={() => {
                remove.mutate(print.id);
              }}
            >
              Delete
            </Button>
            <Button
              small
              look="outline"
              disabled={remove.isPending}
              onPress={() => {
                setIsAsking(false);
              }}
            >
              Keep
            </Button>
          </View>
        </View>
      ) : (
        <View className="flex-row flex-wrap gap-2">
          {filesOf(print).map((file) => (
            <Button
              key={file}
              small
              look="outline"
              className="px-3.5"
              loading={save.isPending && save.variables === file}
              disabled={save.isPending}
              aria-label={`${names[file] ?? file}, ${code}`}
              onPress={() => {
                save.mutate(file);
              }}
            >
              {names[file] ?? file}
            </Button>
          ))}
        </View>
      )}
      <Problem>{error ? messageFor(error) : ""}</Problem>
    </View>
  );
};

const PrintRows = ({ prints }: { prints: PrintSummary[] }) => (
  <View className="overflow-hidden rounded-[18px] border border-line bg-card">
    {prints.map((print, i) => (
      <View key={print.id} className={i ? "border-t border-line" : ""}>
        <PrintRow print={print} />
      </View>
    ))}
  </View>
);

/** The rest stays closed, so that the page never gets long by itself. */
const SHOWN = 5;

export const PastPrints = ({ prints }: { prints: PrintSummary[] }) => {
  const [isAll, setIsAll] = useState(false);
  const older = prints.slice(SHOWN);
  const months = [...new Set(older.map((x) => monthOf(x.created_at)))];
  return (
    <View className="gap-2.5 pt-2">
      <Text role="heading" aria-level={2} className="text-xl font-bold">
        Your prints
      </Text>
      <PrintRows prints={prints.slice(0, SHOWN)} />
      {isAll
        ? months.map((month) => (
            <View key={month} className="gap-2.5 pt-3">
              <Text role="heading" aria-level={3} className="font-semibold">
                {month}
              </Text>
              <PrintRows
                prints={older.filter((x) => monthOf(x.created_at) === month)}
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
              {`Show ${older.length.toString()} older`}
            </Button>
          )}
    </View>
  );
};
