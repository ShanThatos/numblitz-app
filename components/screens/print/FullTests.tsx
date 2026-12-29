import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { NewPrint, PrintedTest } from "~/api/prints";
import { Subject } from "~/api/tournaments";
import { Button } from "~/components/ui/Button";
import { Text } from "~/components/ui/Text";
import { download } from "~/lib/print/download";
import { drawFile } from "~/lib/print/draw";
import { LEVELS, SUBJECTS } from "~/lib/tournament";
import { View } from "react-native";
import { Choice } from "./Choice";
import { Failure } from "./Failure";
import { kindName } from "./save";

type Level = PrintedTest["level"];

const LEVEL_OPTIONS = [
  ["elementary", LEVELS.elementary],
  ["middle", LEVELS.middle],
] as const;
const SUBJECT_OPTIONS = [
  ["number_sense", SUBJECTS.number_sense],
  ["math", SUBJECTS.math],
] as const;
const SIZES = {
  number_sense: "80 problems, 10 minutes",
  math: "50 problems, 40 minutes",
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
export const FullTests = ({
  isSample,
  isMaking,
  error,
  onMake,
}: {
  isSample: boolean;
  isMaking: boolean;
  error: Error | null;
  onMake: (test: NewPrint) => void;
}) => {
  const [level, setLevel] = useState<Level>("elementary");
  const [subject, setSubject] = useState<Subject>("number_sense");
  const sample = useMutation({
    mutationFn: async () => {
      const { default: test } = await SAMPLES[subject][level]();
      const pdf = await drawFile("all", test as unknown as PrintedTest);
      download(`${kindName({ subject, level })}-sample`, pdf);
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
      <Text className="text-[15px] text-soft">{SIZES[subject]}</Text>
      <Button
        loading={isSample ? sample.isPending : isMaking}
        onPress={() => {
          if (isSample) sample.mutate();
          else onMake({ subject, level });
        }}
      >
        {isSample ? "Print a free sample" : "Print a new test"}
      </Button>
      <Failure error={isSample ? sample.error : error} />
    </View>
  );
};
