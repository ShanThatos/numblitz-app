import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { PrintedTest, useMakePrint } from "~/api/prints";
import { messageFor, Subject } from "~/api/tournaments";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { Text } from "~/components/ui/Text";
import { download } from "~/lib/print/download";
import { drawFile } from "~/lib/print/draw";
import { makeFiles } from "~/lib/print/files";
import { LEVELS, SUBJECTS } from "~/lib/tournament";
import { View } from "react-native";
import { Choice } from "./Choice";
import { kindName, savePdf } from "./save";

type Level = PrintedTest["level"];

const LEVEL_OPTIONS = [
  ["elementary", LEVELS.elementary],
  ["middle", LEVELS.middle],
] as const;
const SUBJECT_OPTIONS = [
  ["number_sense", SUBJECTS.number_sense],
  ["math", SUBJECTS.math],
] as const;
const LENGTH_OPTIONS = [
  ["full", "Full length"],
  ["short", "Half length"],
] as const;

const SIZES = {
  number_sense: {
    full: "80 problems, 10 minutes",
    short: "40 problems, 5 minutes",
  },
  math: { full: "50 problems, 40 minutes", short: "25 problems, 20 minutes" },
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

/** New tests like those at competitions, or without a membership a ready-made one of each kind. */
export const FullTests = ({ isSample = false }: { isSample?: boolean }) => {
  const [level, setLevel] = useState<Level>("elementary");
  const [subject, setSubject] = useState<Subject>("number_sense");
  const [length, setLength] = useState<"full" | "short">("full");
  const make = useMakePrint();
  const print = useMutation({
    mutationFn: async () => {
      if (isSample) {
        const { default: sample } = await SAMPLES[subject][level]();
        const pdf = await drawFile("all", sample as unknown as PrintedTest);
        download(`${kindName({ subject, level })}-sample`, pdf);
        return;
      }
      const test = await make.mutateAsync({
        subject,
        level,
        short: length === "short",
      });
      const { test: pdf } = await makeFiles(test.id);
      if (pdf) savePdf("test", test, pdf);
    },
  });
  return (
    <View className="gap-3">
      <Text className="text-lg leading-7">
        Every test comes with an answer key and step-by-step solutions.
      </Text>
      <Choice
        label="School"
        options={LEVEL_OPTIONS}
        value={level}
        onChange={setLevel}
      />
      <Choice
        label="Subject"
        options={SUBJECT_OPTIONS}
        value={subject}
        onChange={setSubject}
      />
      {!isSample && (
        <Choice
          label="Length"
          options={LENGTH_OPTIONS}
          value={length}
          onChange={setLength}
        />
      )}
      <Text className="text-[15px] text-soft">
        {SIZES[subject][isSample ? "full" : length]}
      </Text>
      <Button
        loading={print.isPending}
        onPress={() => {
          print.mutate();
        }}
      >
        {isSample ? "Print a free sample" : "Print a new test"}
      </Button>
      <Problem>{print.error ? messageFor(print.error) : ""}</Problem>
    </View>
  );
};
