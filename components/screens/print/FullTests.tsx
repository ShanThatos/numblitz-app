import { useMutation } from "@tanstack/react-query";
import { NewPrint, PrintedTest } from "~/api/prints";
import { Subject } from "~/api/tournaments";
import { Button } from "~/components/ui/Button";
import { Text } from "~/components/ui/Text";
import { useLevel } from "~/lib/level";
import { download } from "~/lib/print/download";
import { drawFile } from "~/lib/print/draw";
import { View } from "react-native";
import { Choice, LEVEL_OPTIONS } from "./Choice";
import { Failure } from "./Failure";
import { kindName } from "./save";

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
  subject,
  isSample,
  isMaking,
  error,
  onMake,
}: {
  subject: Subject;
  isSample: boolean;
  isMaking: boolean;
  error: Error | null;
  onMake: (test: NewPrint) => void;
}) => {
  const { level, setLevel } = useLevel();
  const sample = useMutation({
    mutationFn: async () => {
      const { default: test } = await SAMPLES[subject][level]();
      const pdf = await drawFile("all", test as unknown as PrintedTest);
      await download(`${kindName({ subject, level })}-sample`, pdf);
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
      <Button
        loading={isSample ? sample.isPending : isMaking}
        onPress={() => {
          if (isSample) sample.mutate();
          else onMake({ subject, level });
        }}
      >
        {isSample ? "Print a Free Sample" : "Print a New Test"}
      </Button>
      <Failure error={isSample ? sample.error : error} />
    </View>
  );
};
