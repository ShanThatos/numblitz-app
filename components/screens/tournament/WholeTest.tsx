import { memo, useCallback, useState } from "react";
import { MissedTrick, TestReview, useMissedTricks } from "~/api/tournaments";
import { FigureView } from "~/components/math/FigureView";
import { ProblemText } from "~/components/math/ProblemText";
import { LETTERS } from "~/components/screens/quiz/Choices";
import { MarkNumber, written } from "~/components/screens/results/Review";
import { TimeChart } from "~/components/screens/results/TimeChart";
import { Solutions } from "~/components/screens/results/WorkedSteps";
import { Drawer, Turn } from "~/components/ui/motion";
import { Tabs } from "~/components/ui/Tabs";
import { Text } from "~/components/ui/Text";
import { rangeText } from "~/lib/answers";
import { mathWidth } from "~/lib/math";
import { useColors } from "~/lib/theme";
import {
  askedWithChoices,
  clock,
  duration,
  isMiss,
  questionsOf,
  QuestionsReview,
  ReviewedQuestion,
  slowestOf,
  trickNamesOf,
} from "~/lib/tournament";
import { trickPath } from "~/lib/trickPage";
import { cn } from "~/lib/utils";
import { useRouter } from "expo-router";
import { ChevronDown, ChevronRight } from "lucide-react-native";
import { Pressable, View } from "react-native";

/** The choices as on the test. The right one is green, and a wrong pick red. */
const Choices = ({ question }: { question: ReviewedQuestion }) => {
  const { problem, answer } = question;
  return (
    <View className="gap-1.5">
      {problem.choices?.map((text, i) => {
        const letter = LETTERS[i];
        const isRight = letter === problem.answer;
        const isPicked = letter === answer;
        return (
          <View key={letter} className="flex-row items-center gap-2.5">
            <View
              className={cn(
                "h-7 w-7 items-center justify-center rounded-lg border border-line",
                isRight && "border-transparent bg-good",
                isPicked && !isRight && "border-transparent bg-bad",
              )}
            >
              <Text className="text-[15px] font-semibold">{letter}</Text>
            </View>
            <View className="shrink">
              <ProblemText size={17}>{text}</ProblemText>
            </View>
            {(isRight || isPicked) && (
              <Text className="text-[15px] text-soft">
                {isPicked ? "Your answer" : "Right answer"}
              </Text>
            )}
          </View>
        );
      })}
    </View>
  );
};

const TrickLink = ({ trick }: { trick: MissedTrick }) => {
  const router = useRouter();
  const colors = useColors();
  return (
    <Pressable
      role="link"
      className="h-11 max-w-full flex-row items-center gap-0.5 self-start active:opacity-60"
      onPress={() => {
        router.push(trickPath(trick));
      }}
    >
      <Text numberOfLines={1} className="shrink text-[15px] font-semibold">
        Learn the trick: {trick.title}
      </Text>
      <ChevronRight size={18} strokeWidth={2.4} color={colors.fg} />
    </Pressable>
  );
};

/** One question. It opens to show how to solve it. */
const QuestionRow = memo(function QuestionRow({
  question,
  trick,
  isOpen,
  onToggle,
}: {
  question: ReviewedQuestion;
  trick?: MissedTrick;
  isOpen: boolean;
  onToggle: (number: number) => void;
}) {
  const colors = useColors();
  const { number, mark, problem, answer, exact, solutions, seconds } = question;
  const rightAnswer = written(problem, problem.answer);
  // A long answer would leave the question only a narrow column beside it.
  const isBelow =
    mathWidth(rightAnswer) > (mathWidth(problem.question) > 9 ? 3 : 5);
  const opens =
    !!solutions || !!trick || !!problem.choices || exact !== undefined;
  const right = (
    <ProblemText size={19} weight={700} align={isBelow ? "left" : "right"}>
      {`${exact === undefined ? "" : "≈ "}${rightAnswer}`}
    </ProblemText>
  );
  const notes = [
    mark === "skipped" && "Skipped",
    mark === "not reached" && "Not reached",
    !!seconds && duration(seconds),
  ].filter((note) => typeof note === "string");

  return (
    <View>
      <Pressable
        role={opens ? "button" : undefined}
        aria-expanded={opens ? isOpen : undefined}
        disabled={!opens}
        className="min-h-14 flex-row items-center gap-3 px-3.5 py-2.5 active:opacity-70"
        onPress={() => {
          onToggle(number);
        }}
      >
        <MarkNumber number={number} mark={mark} star={exact !== undefined} />
        <View className="flex-1 gap-1">
          <ProblemText size={(width) => (width > 9 ? 17 : 19)} weight={500}>
            {problem.choices
              ? askedWithChoices(problem.question)
              : problem.question}
          </ProblemText>
          {problem.figure && (
            <View className="py-2">
              <FigureView figure={problem.figure} />
            </View>
          )}
          {isBelow && (
            <View className="flex-row items-center gap-2">
              <Text className="text-[15px] text-soft">Answer</Text>
              <View className="shrink">{right}</View>
            </View>
          )}
          {(mark === "wrong" || notes.length > 0) && (
            <View className="flex-row flex-wrap items-center gap-x-1.5">
              {mark === "wrong" && (
                <>
                  <Text className="text-[15px] text-soft">
                    {problem.choices ? "You chose" : "You typed"}
                  </Text>
                  <ProblemText size={16} color={colors.soft}>
                    {written(problem, answer)}
                  </ProblemText>
                </>
              )}
              {notes.length > 0 && (
                <Text className="text-[15px] text-soft">
                  {mark === "wrong" && "· "}
                  {notes.join(" · ")}
                </Text>
              )}
            </View>
          )}
        </View>
        {!isBelow && <View className="max-w-[40%] shrink-0">{right}</View>}
        <View className="w-5">
          {opens && (
            <Turn on={isOpen}>
              <ChevronDown size={20} color={colors.fg} />
            </Turn>
          )}
        </View>
      </Pressable>
      {opens && (
        <Drawer open={isOpen}>
          <View className="gap-4 px-3.5 pb-4 pt-1">
            {exact !== undefined && <Text>{rangeText(exact)}</Text>}
            {problem.choices && <Choices question={question} />}
            {solutions && (
              <Solutions solutions={solutions} problem={problem.question} />
            )}
            {trick && <TrickLink trick={trick} />}
          </View>
        </Drawer>
      )}
    </View>
  );
});

type Shown = "all" | "missed" | "slowest";

/** Where the time went, then every question of a test with its answer and solution. */
export function WholeTest({
  review,
  title = "The whole test",
}: {
  review: QuestionsReview & Partial<Pick<TestReview, "reached" | "time">>;
  title?: string;
}) {
  const [shown, setShown] = useState<Shown>("all");
  const [open, setOpen] = useState<number>();
  const toggle = useCallback((number: number) => {
    setOpen((open) => (open === number ? undefined : number));
  }, []);
  const questions = questionsOf(review);
  const { data: tricks } = useMissedTricks(trickNamesOf(questions));
  const lists: Record<Shown, ReviewedQuestion[]> = {
    all: questions,
    missed: questions.filter(isMiss),
    slowest: slowestOf(questions),
  };
  const { time, seconds = [], reached = 0, marks } = review;
  const count = (list: Shown) => lists[list].length.toString();

  return (
    <View className="gap-7">
      {reached > 0 && time !== undefined && (
        <View className="gap-2.5">
          <View className="flex-row items-baseline justify-between gap-3">
            <Text role="heading" aria-level={2} className="text-xl font-bold">
              Your time: {clock(time)}
            </Text>
            <Text className="text-[15px] text-soft">
              about {duration(Math.max(1, Math.round(time / reached)))} each
            </Text>
          </View>
          {lists.slowest.length > 0 && (
            <TimeChart
              marks={marks.slice(0, reached)}
              times={seconds.slice(0, reached)}
            />
          )}
        </View>
      )}
      <View className="gap-3">
        <Text role="heading" aria-level={2} className="text-xl font-bold">
          {title}
        </Text>
        <Tabs<Shown>
          tabs={[
            { key: "all", label: `All ${count("all")}` },
            ...(lists.missed.length
              ? [{ key: "missed" as const, label: `Missed ${count("missed")}` }]
              : []),
            ...(lists.slowest.length
              ? [{ key: "slowest" as const, label: "Took longest" }]
              : []),
          ]}
          active={shown}
          onPress={setShown}
        />
        <View className="overflow-hidden rounded-[18px] border border-line bg-card">
          {lists[shown].map((question, i) => (
            <View
              key={question.number}
              className={cn(i > 0 && "border-t border-line")}
            >
              <QuestionRow
                question={question}
                isOpen={open === question.number}
                onToggle={toggle}
                trick={tricks?.find(({ name }) => name === question.trick)}
              />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
