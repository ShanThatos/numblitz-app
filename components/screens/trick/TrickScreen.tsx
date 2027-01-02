import { useState } from "react";
import { Trick } from "~/api/tricks";
import { MathText } from "~/components/math/MathText";
import { ForMembers } from "~/components/screens/membership/ForMembers";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { Appear } from "~/components/ui/motion";
import { SplitPage } from "~/components/ui/SplitPage";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import useWideScreen from "~/hooks/use-wide-screen";
import { INK } from "~/lib/colors";
import { trickPath } from "~/lib/trickPage";
import { cn } from "~/lib/utils";
import { ChevronLeft } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { Explanation } from "./Explanation";
import { KnowFirst } from "./KnowFirst";
import { Lead } from "./Lead";
import { Related } from "./Related";
import { TrickTitle } from "./TrickTitle";

interface TrickScreenProps {
  trick: Trick;
  firstTab?: number;
  bestScore?: number;
  isLocked: boolean;
  onPractice: () => void;
  onQuiz: () => void;
  onRefresh: () => void;
}

export default function TrickScreen({
  trick,
  firstTab = 0,
  bestScore,
  isLocked,
  onPractice,
  onQuiz,
  onRefresh,
}: TrickScreenProps) {
  const goBack = useGoBack("/");
  const wide = useWideScreen();
  const { idea, sections } = trick.lesson;
  const [current, setCurrent] = useState(sections[firstTab] ? firstTab : 0);
  const section = sections[current] ?? sections[0];
  const [hasChanged, setHasChanged] = useState(false);

  return (
    <SplitPage
      onRefresh={onRefresh}
      panel={
        <View className="gap-4">
          <View className="-mx-2 flex-row items-center justify-between">
            <IconButton
              icon={ChevronLeft}
              label="Back"
              iconClassName="text-ink"
              onPress={goBack}
            />
            {bestScore !== undefined && (
              <Text className="pr-2 font-medium text-[15px] text-ink">
                Best Score {bestScore.toFixed(0)}%
              </Text>
            )}
          </View>
          <View className="gap-[7px]">
            <TrickTitle>{trick.title}</TrickTitle>
            <MathText size={17} color={INK}>
              {idea}
            </MathText>
          </View>
          {sections.length > 1 && (
            <View role="tablist" className="flex-row flex-wrap gap-2">
              {sections.map(({ label }, i) => (
                <Pressable
                  key={i}
                  role="tab"
                  aria-selected={i === current}
                  onPress={() => {
                    setCurrent(i);
                    setHasChanged(true);
                  }}
                  className={cn(
                    "h-10 justify-center rounded-xl border-2 border-deep px-3.5 active:scale-[0.96] active:opacity-70 web:transition-[scale,opacity] web:duration-150",
                    i === current && "bg-deep",
                  )}
                >
                  <MathText
                    size={15}
                    weight={600}
                    isOneLine
                    color={i === current ? "#fff" : INK}
                  >
                    {label ?? ""}
                  </MathText>
                </Pressable>
              ))}
            </View>
          )}
          <Appear key={current} when={hasChanged} from="change">
            <Lead section={section} />
          </Appear>
        </View>
      }
      footer={
        isLocked ? (
          <ForMembers
            text="Practice and quizzes on this topic come with a NumBlitz membership."
            to={trickPath(trick)}
            look={wide ? "coral" : "main"}
            className="text-[15px] leading-[21px]"
          />
        ) : (
          <Footer timed={trick.timed} onPractice={onPractice} onQuiz={onQuiz} />
        )
      }
    >
      <KnowFirst topics={trick.builds_on} />
      {/* A new key puts covered charts and open rows back as they were. */}
      <Appear
        key={`${current.toString()} explanation`}
        when={hasChanged}
        from="change"
      >
        <Explanation section={section} />
      </Appear>
      <Related trick={trick} />
    </SplitPage>
  );
}

const Footer = ({
  timed,
  onPractice,
  onQuiz,
}: Pick<TrickScreenProps, "onPractice" | "onQuiz"> & { timed: boolean }) => {
  const wide = useWideScreen();
  const main = wide ? "deep" : "strong";
  const other = wide ? "tile" : "outline";
  return (
    <View className="flex-row gap-2.5">
      <Button
        look={timed ? other : main}
        className="flex-[1.35] px-2"
        onPress={onPractice}
      >
        Practice
      </Button>
      <Button
        look={timed ? main : other}
        className="flex-1 px-2"
        onPress={onQuiz}
      >
        {timed ? "5-Minute Quiz" : "Quiz"}
      </Button>
    </View>
  );
};
