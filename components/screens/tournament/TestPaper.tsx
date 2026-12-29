import {
  ComponentRef,
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import { Points } from "~/api/tournaments";
import {
  Hint,
  KeyHints,
  typingHints,
} from "~/components/screens/quiz/KeyHints";
import { Keypad } from "~/components/screens/quiz/Keypad";
import { TimeLeft } from "~/components/screens/quiz/TimeLeft";
import { useReducedMotion } from "~/components/ui/animated";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { Text } from "~/components/ui/Text";
import useKeyPresses from "~/hooks/use-key-presses";
import useQuestionTimes from "~/hooks/use-question-times";
import useQuizSpace from "~/hooks/use-quiz-space";
import useStatusBar from "~/hooks/use-status-bar";
import useWideScreen from "~/hooks/use-wide-screen";
import { emptyInput, isEmpty } from "~/lib/quiz/input";
import {
  AnswerChanges,
  changesBetween,
  draftOf,
  isChoice,
  PaperEvent,
  paperReducer,
  startPaper,
} from "~/lib/tournament/paper";
import { cn } from "~/lib/utils";
import { LayoutGrid, X } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PaperProblem, PaperQuestion } from "./PaperQuestion";

const INK = "#121014";
const clamp = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, low), high);

const SIDE_WIDTH = 324;
/** The number and the space around a question. */
const AROUND_QUESTION = 58;

const pointsFor = (points: Points) => [
  `Right: +${points.right.toString()}.`,
  points.skipped === 0
    ? `Wrong: −${(-points.wrong).toString()}. Skipped: 0.`
    : `Wrong or skipped: −${(-points.wrong).toString()}. Questions after your last answer don’t count.`,
];

const rulesFor = (
  isAllChoices: boolean,
  points: Points | undefined,
  hasStars: boolean,
) =>
  [
    "Answer in any order.",
    !points
      ? "You can change your answers until you finish."
      : isAllChoices
        ? "You can change your answers until time is up."
        : "Once you enter an answer, you can’t change it.",
    ...(points ? pointsFor(points) : []),
    ...(hasStars ? ["A star (*) means estimate: within 5% is right."] : []),
  ].join(" ");

/** All question numbers, dark where there is an answer. */
const Numbers = ({
  answers,
  active,
  onPress,
}: {
  answers: string[];
  active: number | null;
  onPress: (index: number) => void;
}) => (
  <View className="flex-row flex-wrap">
    {answers.map((answer, i) => (
      <View key={i} className="w-[10%] p-0.5">
        <Pressable
          role="button"
          aria-label={`Question ${(i + 1).toString()}, ${answer ? "answered" : "no answer"}`}
          onPress={() => {
            onPress(i);
          }}
          className={cn(
            "h-9 items-center justify-center rounded-lg border-2 border-transparent bg-key active:opacity-60",
            answer && "bg-deep",
            i === active && "border-deep",
            i === active && !answer && "bg-tile",
          )}
        >
          <Text
            className={cn(
              "text-[13px] text-ink font-semibold web:select-none",
              answer && "text-[#fff]",
            )}
          >
            {i + 1}
          </Text>
        </Pressable>
      </View>
    ))}
  </View>
);

const Finish = ({
  kind,
  open,
  asking,
  onAsk,
  onFinish,
}: {
  kind: "test" | "quiz";
  /** How many questions have no answer. */
  open: number;
  asking: boolean;
  onAsk: (asking: boolean) => void;
  onFinish: () => void;
}) => {
  const wide = useWideScreen();
  if (open && !asking) {
    return (
      <Button
        look="deep"
        onPress={() => {
          onAsk(true);
        }}
      >
        Finish
      </Button>
    );
  }
  return (
    <View role="alert" className="gap-3">
      <Text className="text-center text-[17px] text-ink font-semibold">
        {open === 0
          ? "Every question has an answer."
          : open === 1
            ? "1 question has no answer.\nFinish now?"
            : `${open.toString()} questions have no answer.\nFinish now?`}
      </Text>
      <View className={wide ? "gap-2" : "flex-row gap-2"}>
        {open > 0 && (
          <Button
            look="tile"
            className={wide ? undefined : "flex-1"}
            onPress={() => {
              onAsk(false);
            }}
          >
            Keep working
          </Button>
        )}
        <Button
          look="deep"
          className={wide ? undefined : "flex-1"}
          onPress={onFinish}
        >
          {`Finish ${kind}`}
        </Button>
      </View>
    </View>
  );
};

interface TestPaperProps {
  title: string;
  problems: PaperProblem[];
  /** Without them it's a custom quiz, where any answer can change. */
  points?: Points;
  /** When the clock runs out, in milliseconds. Without it there is no clock. */
  endsAt?: number;
  /** Given before, to go on with them. */
  firstAnswers: string[];
  /** Spent on each question before. */
  firstSeconds: number[];
  onAnswer: (changes: AnswerChanges, seconds: number[]) => void;
  /** Called once. */
  onFinish: (seconds: number[]) => void;
  onLeave: () => void;
}

/** A test or custom quiz like one on paper: many questions at once, answered in any order. */
export function TestPaper({
  title,
  problems,
  points,
  endsAt,
  firstAnswers,
  firstSeconds,
  onAnswer,
  onFinish,
  onLeave,
}: TestPaperProps) {
  useStatusBar("coral");
  const insets = useSafeAreaInsets();
  const isStill = useReducedMotion();
  const isQuiz = !points;
  const wide = useWideScreen();
  const { width, space, sideways, hasKeyboard } = useQuizSpace();

  const [state, dispatch] = useReducer(paperReducer, undefined, () =>
    startPaper(problems, firstAnswers, isQuiz),
  );
  const { answers, active, drafts } = state;
  const [blanks] = useState(() =>
    problems.map(({ format }) => emptyInput(format)),
  );
  const isAllChoices = problems.every(isChoice);
  const open = answers.filter((answer) => !answer).length;

  /** Whether the numbers cover the questions. On a wide screen they stand beside them. */
  const [showsNumbers, setShowsNumbers] = useState(false);
  const [isAsking, setIsAsking] = useState(false);

  // Before the answers are reported, so that their time is counted.
  const secondsSoFar = useQuestionTimes(state, firstSeconds);
  const latestOnAnswer = useRef(onAnswer);
  useEffect(() => {
    latestOnAnswer.current = onAnswer;
  });
  const reported = useRef(answers);
  useEffect(() => {
    if (reported.current === answers) return;
    latestOnAnswer.current(
      changesBetween(reported.current, answers),
      secondsSoFar(),
    );
    reported.current = answers;
  }, [answers, secondsSoFar]);

  const isFinished = useRef(false);
  const finish = () => {
    if (isFinished.current) return;
    isFinished.current = true;
    onFinish(secondsSoFar(true));
  };

  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const paper = useRef<ComponentRef<typeof View>>(null);
  const rows = useRef<(ComponentRef<typeof View> | null)[]>([]);
  const view = useRef({ top: 0, height: 0 });
  /** Scrolls only when the question isn't in view, or when it was picked by its number. */
  const reveal = useCallback(
    (index: number, always = false, moves = true) => {
      if (!paper.current) return;
      rows.current[index]?.measureLayout(paper.current, (_x, y, _w, height) => {
        const { top, height: room } = view.current;
        // Not laid out yet. `onLayout` asks again.
        if (!room) return;
        const isInView = y >= top + 8 && y + height <= top + room - 8;
        if (isInView && !always) return;
        // Leaves the questions that follow in view.
        const y0 = Math.max(0, y - Math.min(room / 5, 120));
        list.current?.scrollTo({ y: y0, animated: moves && !isStill });
      });
    },
    [isStill],
  );
  useEffect(() => {
    if (active !== null) reveal(active);
  }, [active, reveal]);

  // The same function every time, so that only the questions that change are drawn again.
  const act = useCallback(
    (event: PaperEvent) => {
      setIsAsking(false);
      dispatch(event);
    },
    [setIsAsking],
  );
  const enter = () => {
    act({ type: "enter" });
  };
  const goToNumber = (index: number) => {
    setShowsNumbers(false);
    act({ type: "go", index });
    reveal(index, true);
  };
  const problem = active === null ? null : problems[active];
  const isChoosing = problem ? isChoice(problem) : isAllChoices;
  useKeyPresses({
    onInput: (event) => {
      act({ type: "input", event });
    },
    onEnter: enter,
    onLetter:
      active !== null && isChoosing
        ? (letter) => {
            act({ type: "choose", index: active, letter });
          }
        : undefined,
    onMove: (step) => {
      act({ type: "move", step });
    },
    off: active === null || isAsking || showsNumbers,
  });

  const listWidth = wide
    ? width - SIDE_WIDTH
    : sideways && !isAllChoices
      ? width / 2
      : width;
  const columns = wide && listWidth >= 700 ? 2 : 1;
  const paperWidth = Math.min(listWidth - 16, columns === 2 ? 1080 : 700);
  const questionWidth = (paperWidth - 16) / columns - AROUND_QUESTION;
  // Like the pages of a test: down the left side first, then down the right.
  const inColumn = columns === 1 ? problems.length : isAllChoices ? 5 : 10;
  const starts = (from: number, to: number, step: number) =>
    Array.from(
      { length: Math.ceil((to - from) / step) },
      (_, i) => from + i * step,
    );

  const questions = (
    <ScrollView
      ref={list}
      className="flex-1"
      scrollEventThrottle={32}
      onScroll={({ nativeEvent }) => {
        view.current.top = nativeEvent.contentOffset.y;
      }}
      onLayout={({ nativeEvent }) => {
        const isFirst = !view.current.height;
        view.current.height = nativeEvent.layout.height;
        // A test that goes on opens at the right place, without scrolling there.
        if (isFirst && active !== null) reveal(active, false, false);
      }}
      contentContainerClassName="items-center px-2 pb-3"
    >
      <View
        ref={paper}
        collapsable={false}
        className="rounded-[18px] bg-card px-2 py-3"
        style={{ width: paperWidth }}
      >
        <Text className="px-3 pb-3 text-[15px] leading-[21px] text-soft">
          {rulesFor(
            isAllChoices,
            points,
            problems.some(({ estimate }) => estimate),
          )}
        </Text>
        {starts(0, problems.length, inColumn * columns).map((page) => (
          <View
            key={page}
            className={cn(
              "flex-row",
              page > 0 && "mt-3 border-t border-line pt-3",
            )}
          >
            {starts(page, page + inColumn * columns, inColumn).map((first) => (
              <View key={first} style={{ width: (paperWidth - 16) / columns }}>
                {problems.slice(first, first + inColumn).map((question, i) => {
                  const index = first + i;
                  return (
                    <View
                      key={index}
                      collapsable={false}
                      ref={(row) => {
                        rows.current[index] = row;
                      }}
                    >
                      <PaperQuestion
                        index={index}
                        problem={question}
                        // One that is being changed is back in its boxes.
                        answer={
                          index === active && !isChoice(question)
                            ? ""
                            : answers[index]
                        }
                        draft={
                          index === active
                            ? draftOf(state, index)
                            : (drafts[index] ?? blanks[index])
                        }
                        canChange={isQuiz}
                        active={index === active}
                        width={questionWidth}
                        dispatch={act}
                      />
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
        ))}
        {!wide && (open > 0 || isAllChoices || isQuiz) && (
          <View className="px-2 pt-4">
            <Button
              onPress={() => {
                setShowsNumbers(true);
                setIsAsking(true);
              }}
            >
              Finish
            </Button>
          </View>
        )}
      </View>
    </ScrollView>
  );

  const numbers = (
    <Numbers answers={answers} active={active} onPress={goToNumber} />
  );
  const finishing = (
    <Finish
      kind={isQuiz ? "quiz" : "test"}
      open={open}
      asking={isAsking}
      onAsk={(asking) => {
        setIsAsking(asking);
        if (!asking) setShowsNumbers(false);
      }}
      onFinish={finish}
    />
  );
  const draft = active === null ? null : draftOf(state, active);
  const keys =
    problem && draft && !isChoice(problem) ? (
      <Keypad
        format={problem.format}
        state={draft}
        twoParts={false}
        keyHeight={
          sideways
            ? clamp((space - 80) / 4 - 8, 34, 58)
            : clamp((space - 330) / 4 - 8, 44, 58)
        }
        enterLabel={isEmpty(draft) ? "Skip" : "Enter"}
        onInput={(event) => {
          act({ type: "input", event });
        }}
        onEnter={enter}
      />
    ) : null;
  const hints: Hint[] = isChoosing
    ? [
        ["A, B, …", "choose"],
        ["↑ ↓", "change question"],
        ["Enter", "next unanswered"],
      ]
    : [
        ...(problem && draft ? typingHints(problem.format, draft) : []),
        ["C", "clear"],
        ["↑ ↓", "change question"],
        ["Enter", "enter or skip"],
      ];

  const count = `${(problems.length - open).toString()} of ${problems.length.toString()}`;
  const header = (
    <View
      className="flex-row items-center justify-between px-2"
      style={{ paddingVertical: sideways ? 0 : 6 }}
    >
      <View className="w-24">
        <IconButton icon={X} label="Leave" color={INK} onPress={onLeave} />
      </View>
      {wide ? (
        <Text className="text-[17px] text-ink font-semibold">
          {title}, {count} answered
        </Text>
      ) : (
        <Pressable
          role="button"
          aria-expanded={showsNumbers}
          aria-label={`${count} answered. All questions`}
          onPress={() => {
            setIsAsking(false);
            setShowsNumbers(!showsNumbers);
          }}
          className="h-10 flex-row items-center gap-2 rounded-xl bg-key px-3.5 active:opacity-60"
        >
          <LayoutGrid size={18} strokeWidth={2.4} color={INK} />
          <Text className="text-ink font-semibold">{count}</Text>
        </Pressable>
      )}
      <View className="w-24 items-end pr-2.5">
        {endsAt !== undefined && <TimeLeft endsAt={endsAt} onTimeUp={finish} />}
      </View>
    </View>
  );

  return (
    <View
      className="flex-1 bg-coral"
      style={{
        paddingTop: insets.top,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      {header}
      <View className={cn("flex-1", (wide || sideways) && "flex-row")}>
        {questions}
        {wide ? (
          <ScrollView
            style={{ width: SIDE_WIDTH, flexGrow: 0 }}
            contentContainerClassName="gap-5 px-3 pb-4"
          >
            {numbers}
            {finishing}
            {hasKeyboard ? <KeyHints hints={hints} /> : keys}
          </ScrollView>
        ) : (
          (!!keys || open === 0) && (
            <View
              className={cn(
                "mx-auto w-full max-w-[560px] px-3 pt-2",
                sideways && "w-1/2 justify-center",
              )}
              style={{ paddingBottom: Math.max(insets.bottom, 12) }}
            >
              {keys ?? finishing}
            </View>
          )
        )}
        {!wide && showsNumbers && (
          <ScrollView
            className="absolute inset-0 bg-coral"
            contentContainerClassName="mx-auto w-full max-w-[560px] gap-5 px-3 pb-8 pt-2"
          >
            {numbers}
            {finishing}
          </ScrollView>
        )}
      </View>
    </View>
  );
}
