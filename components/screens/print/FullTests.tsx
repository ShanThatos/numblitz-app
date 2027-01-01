import { useMutation } from "@tanstack/react-query";
import { NewPrint, PrintedTest } from "~/api/prints";
import { Subject } from "~/api/tournaments";
import { Button } from "~/components/ui/Button";
import { Text } from "~/components/ui/Text";
import { Level, useLevel } from "~/lib/level";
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

export const loadSample = async (subject: Subject, level: Level) =>
  (await SAMPLES[subject][level]()).default as unknown as PrintedTest;

const About = () => (
  <Text className="text-lg leading-7">
    Every test comes with an answer key and step-by-step solutions.
  </Text>
);

const SchoolChoice = () => {
  const { level, setLevel } = useLevel();
  return (
    <Choice
      label="School"
      options={LEVEL_OPTIONS}
      value={level}
      onChange={setLevel}
    />
  );
};

/** New tests like those at competitions, for members. */
export const FullTests = ({
  subject,
  isMaking,
  error,
  onMake,
}: {
  subject: Subject;
  isMaking: boolean;
  error: Error | null;
  onMake: (test: NewPrint) => void;
}) => {
  const { level } = useLevel();
  return (
    <View className="gap-3">
      <About />
      <SchoolChoice />
      <Button
        loading={isMaking}
        onPress={() => {
          onMake({ subject, level });
        }}
      >
        Print a New Test
      </Button>
      <Failure error={error} />
    </View>
  );
};

/** A ready-made test of each kind, free for everyone. */
export const SampleTest = ({ subject }: { subject: Subject }) => {
  const { level } = useLevel();
  const save = useMutation({
    mutationFn: async () => {
      const pdf = await drawFile("all", await loadSample(subject, level));
      await download(`${kindName({ subject, level })}-sample`, pdf);
    },
  });
  return (
    <View className="gap-3">
      <About />
      <SchoolChoice />
      <Button
        loading={save.isPending}
        onPress={() => {
          save.mutate();
        }}
      >
        Print a Free Sample
      </Button>
      <Failure error={save.error} />
    </View>
  );
};
