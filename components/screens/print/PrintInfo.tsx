import { useMutation } from "@tanstack/react-query";
import { filesOf, PrintFile, PrintSummary, testCode } from "~/api/prints";
import { messageFor } from "~/api/tournaments";
import { TrickSummary } from "~/api/tricks";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { getFile } from "~/lib/print/files";
import { topicsLine } from "~/lib/print/topicsLine";
import { day, LEVELS, SUBJECTS } from "~/lib/tournament";
import { View } from "react-native";
import { savePdf } from "./save";

export const kindOf = ({ subject }: PrintSummary) =>
  subject === "worksheet" ? "quiz" : "test";

/** Short enough for all to stand on one line of a phone (the owner's wish). */
const FILE_NAMES = {
  test: { test: "Test", key: "Key & Solutions", all: "All" },
  quiz: { lessons: "Topics", test: "Quiz", key: "Answers", all: "All" },
};

const FULL_LENGTHS = { number_sense: 80, math: 50 };

/** Such as "Middle School Number Sense". */
export const nameOf = (
  print: PrintSummary,
  tricks: TrickSummary[] | undefined,
) => {
  if (print.subject !== "worksheet")
    return `${LEVELS[print.level]} ${SUBJECTS[print.subject]}`;
  const titles = print.topics.flatMap(
    ({ name }) => tricks?.find((trick) => trick.name === name)?.title ?? [],
  );
  return topicsLine(titles) || "Custom Quiz";
};

/** Such as "40 problems", or nothing for a whole test. */
const lengthOf = ({ subject, length }: PrintSummary) =>
  !length || (subject !== "worksheet" && length === FULL_LENGTHS[subject])
    ? ""
    : `${length.toString()} ${length === 1 ? "problem" : "problems"}`;

/** Such as "Monday, December 28, 40 problems, 1A2B3". */
export const detailsOf = (print: PrintSummary) =>
  [day(print.created_at), lengthOf(print), testCode(print)]
    .filter(Boolean)
    .join(", ");

/** A button for each PDF. */
export const FileButtons = ({
  print,
  disabled = false,
  onOpen,
}: {
  print: PrintSummary;
  disabled?: boolean;
  onOpen?: () => void;
}) => {
  const save = useMutation({
    mutationFn: async (file: PrintFile) => {
      await savePdf(file, print, await getFile(print.id, file));
    },
  });
  const names: Partial<Record<PrintFile, string>> = FILE_NAMES[kindOf(print)];
  return (
    <View className="gap-2">
      <View className="flex-row flex-wrap gap-1.5">
        {filesOf(print).map((file) => (
          <Button
            key={file}
            small
            look="outline"
            className="h-9 rounded-xl px-3"
            loading={save.isPending && save.variables === file}
            disabled={disabled || save.isPending}
            aria-label={`${names[file] ?? file}, ${testCode(print)}`}
            onPress={() => {
              onOpen?.();
              save.mutate(file);
            }}
          >
            {names[file] ?? file}
          </Button>
        ))}
      </View>
      <Problem>{save.error ? messageFor(save.error) : ""}</Problem>
    </View>
  );
};
