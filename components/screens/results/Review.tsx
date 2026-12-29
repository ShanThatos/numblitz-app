import { ReactNode, useState } from "react";
import { useSolutions } from "~/api/steps";
import { MathProblem } from "~/api/types";
import { FigureView } from "~/components/math/FigureView";
import { ProblemText } from "~/components/math/ProblemText";
import { Appear, Drawer, Turn } from "~/components/ui/motion";
import { Text } from "~/components/ui/Text";
import { rangeText } from "~/lib/answers";
import { wrongDigits } from "~/lib/quiz/feedback";
import { Mark } from "~/lib/quiz/grade";
import { useColors } from "~/lib/theme";
import { Solution } from "~/lib/trickPage";
import { cn } from "~/lib/utils";
import { ChevronDown } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { WorkedSteps } from "./WorkedSteps";

const MARK_COLORS: Record<Mark | "not reached", string> = {
  right: "bg-good",
  wrong: "bg-bad",
  skipped: "bg-skip",
  "not reached": "border border-line",
};

/** The number of a problem, colored by how it went. */
export const MarkNumber = ({
  number,
  mark,
  star,
}: {
  number: number;
  mark: keyof typeof MARK_COLORS;
  /** Contests put one at each estimate. */
  star?: boolean;
}) => (
  <View
    className={cn(
      "h-[30px] min-w-[30px] items-center justify-center rounded-[9px]",
      MARK_COLORS[mark],
    )}
  >
    <Text className="text-[15px] font-bold">
      {star && "*"}
      {number}
    </Text>
  </View>
);

/** An answer as text: a choice stands for its letter. */
export const written = (
  { format, choices, units }: MathProblem,
  answer: string,
) => {
  if (format === "multiplechoice") {
    const index = answer ? "ABCDEFG".indexOf(answer) : -1;
    return choices?.[index] ?? answer;
  }
  // A box that was left empty.
  const filled =
    (format === "money" ? "\\$" : "") + answer.replace(/\{\}/g, "{\\text{?}}");
  // Units in brackets only say how to write the answer, except for a base: a
  // number means nothing without it.
  return units && (!units.startsWith("(") || units.startsWith("(base "))
    ? `${filled}${/^[%°]/.test(units) ? "" : " "}${units}`
    : filled;
};

const Line = ({ label, children }: { label: string; children: ReactNode }) => (
  <View className="min-h-[34px] flex-row items-center justify-between gap-3">
    <Text className="text-[15px] text-soft">{label}</Text>
    <View className="shrink">{children}</View>
  </View>
);

const Digits = ({
  digits,
}: {
  digits: { text: string; isWrong?: boolean }[];
}) => (
  <View
    accessible
    aria-label={digits.map(({ text }) => text).join("")}
    className="flex-row"
  >
    {digits.map(({ text, isWrong }, i) => (
      <View
        key={i}
        className={cn("w-5 items-center rounded-md", isWrong && "bg-bad")}
      >
        <Text className="text-2xl font-bold">{text || " "}</Text>
      </View>
    ))}
  </View>
);

const Mistake = ({
  problem,
  answer,
  number,
  mark,
  solutions,
  isOpen,
  onToggle,
}: {
  problem: MathProblem;
  answer: string;
  number: number;
  mark: Mark;
  solutions?: Solution[] | null;
  isOpen: boolean;
  onToggle: () => void;
}) => {
  const { exact } = problem;
  const digits =
    mark === "wrong" && !problem.units && exact === undefined
      ? wrongDigits(answer, problem.answer)
      : null;
  return (
    <View className="gap-1.5 rounded-[18px] border border-line bg-card px-4 py-3.5">
      <View className="flex-row items-center gap-2.5 pb-1">
        <MarkNumber number={number} mark={mark} />
        <View className="flex-1">
          <ProblemText size={(width) => (width > 11 ? 17 : 21)} weight={700}>
            {problem.question}
          </ProblemText>
        </View>
      </View>
      {problem.figure && (
        <View className="pb-2">
          <FigureView figure={problem.figure} centered />
        </View>
      )}
      <Line label="You">
        {mark === "skipped" ? (
          <Text className="text-lg font-medium">No answer</Text>
        ) : digits ? (
          <Digits
            digits={digits.map(({ given, isWrong }) => ({
              text: given,
              isWrong,
            }))}
          />
        ) : (
          <ProblemText size={24} weight={700} align="right">
            {written(problem, answer)}
          </ProblemText>
        )}
      </Line>
      <Line label="Answer">
        {digits ? (
          <Digits digits={digits.map(({ expected }) => ({ text: expected }))} />
        ) : (
          <ProblemText size={24} weight={700} align="right">
            {`${exact === undefined ? "" : "≈ "}${written(problem, problem.answer)}`}
          </ProblemText>
        )}
      </Line>
      {exact !== undefined && (
        <Text className="text-[15px] text-soft">{rangeText(exact)}</Text>
      )}
      {solutions && (
        <Appear from="still">
          <View className="-mb-2 pt-1">
            <WorkedSteps
              solutions={solutions}
              problem={problem.question}
              isOpen={isOpen}
              onToggle={onToggle}
            />
          </View>
        </Appear>
      )}
    </View>
  );
};

const SHOWN_AT_FIRST = 5;

interface ReviewProps {
  /** The name of the trick, if it still exists. */
  trick?: string;
  problems: MathProblem[];
  answers: string[];
  marks: Mark[];
  times?: number[];
}

/** The mistakes to look at, then the right answers folded away. */
export function Review({
  trick,
  problems,
  answers,
  marks,
  times,
}: ReviewProps) {
  const colors = useColors();
  const [showAll, setShowAll] = useState(false);
  // The number of a mistake with its steps, or the right answers: one at a time.
  const [open, setOpen] = useState<number | "right">();
  const showRight = open === "right";
  const toggle = (what: number | "right") => {
    setOpen(open === what ? undefined : what);
  };
  const indexes = problems.map((_, i) => i);
  const byMark = (mark: Mark) => indexes.filter((i) => marks[i] === mark);
  const right = byMark("right");
  const mistakes = [...byMark("wrong"), ...byMark("skipped")];
  const solutions = useSolutions(
    trick,
    mistakes.map((i) => problems[i]),
  );
  // Folding away a single card would not save any room.
  const shown =
    showAll || mistakes.length <= SHOWN_AT_FIRST + 1
      ? mistakes
      : mistakes.slice(0, SHOWN_AT_FIRST);

  return (
    <View className="gap-5">
      {!!mistakes.length && (
        <View className="gap-2.5">
          <Text role="heading" aria-level={2} className="text-xl font-bold">
            Problems You Missed
          </Text>
          {shown.map((i, at) => (
            <Appear key={i} delay={(at % SHOWN_AT_FIRST) * 50}>
              <Mistake
                problem={problems[i]}
                answer={answers[i] ?? ""}
                number={i + 1}
                mark={marks[i]}
                solutions={solutions[at]}
                isOpen={open === i}
                onToggle={() => {
                  toggle(i);
                }}
              />
            </Appear>
          ))}
          {shown.length < mistakes.length && (
            <Pressable
              role="button"
              className="h-[52px] items-center justify-center rounded-2xl border-[1.5px] border-line active:opacity-70"
              onPress={() => {
                setShowAll(true);
              }}
            >
              <Text className="font-semibold">
                See the Other {mistakes.length - shown.length}
              </Text>
            </Pressable>
          )}
        </View>
      )}
      {!!right.length && (
        <View className="border-y border-line">
          <Pressable
            role="button"
            aria-expanded={showRight}
            className="h-14 flex-row items-center justify-between active:opacity-70"
            onPress={() => {
              toggle("right");
            }}
          >
            <Text className="text-[17px] font-bold">
              {right.length} right {right.length === 1 ? "answer" : "answers"}
            </Text>
            <Turn on={showRight}>
              <ChevronDown size={24} color={colors.fg} />
            </Turn>
          </Pressable>
          <Drawer open={showRight}>
            {right.map((i) => (
              <View
                key={i}
                className="min-h-[46px] flex-row items-center gap-2.5 border-t border-line py-1.5"
              >
                <MarkNumber number={i + 1} mark="right" />
                <View className="flex-1">
                  <ProblemText size={18}>{problems[i].question}</ProblemText>
                  {problems[i].figure && (
                    <View className="py-2">
                      <FigureView figure={problems[i].figure} size={13} />
                    </View>
                  )}
                </View>
                <ProblemText size={18} weight={700}>
                  {written(problems[i], problems[i].answer)}
                </ProblemText>
                {times?.[i] !== undefined && (
                  <Text className="w-9 text-right text-sm text-soft">
                    {Math.round(times[i])}s
                  </Text>
                )}
              </View>
            ))}
          </Drawer>
        </View>
      )}
    </View>
  );
}
