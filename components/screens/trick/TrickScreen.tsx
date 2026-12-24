import { useState } from "react";
import { Trick } from "~/api/tricks";
import { Maths } from "~/components/math/Maths";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { SplitPage } from "~/components/ui/SplitPage";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import useWideScreen from "~/hooks/use-wide-screen";
import { cn } from "~/lib/utils";
import { ArrowLeft, ChevronLeft } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { Explanation } from "./Explanation";
import { Lead } from "./Lead";

const INK = "#121014";

const problemSize = (problem: string) => {
  const length = problem.replace(/[{}]/g, "").length;
  return length > 24 ? 20 : length > 15 ? 25 : 33;
};

interface TrickScreenProps {
  trick: Trick;
  bestScore?: number;
  onPractice: () => void;
  onQuiz: () => void;
  onRefresh: () => void;
}

export default function TrickScreen({
  trick,
  bestScore,
  onPractice,
  onQuiz,
  onRefresh,
}: TrickScreenProps) {
  const goBack = useGoBack("/");
  const { idea, sections } = trick.page;
  const [current, setCurrent] = useState(0);
  const section = sections[current] ?? sections[0];
  // A chart comes first, and a chain already starts with the problem.
  const problem =
    section.chart || section.chain?.[0] === section.problem
      ? undefined
      : section.problem;

  return (
    <SplitPage
      onRefresh={onRefresh}
      panel={
        <View className="gap-4">
          <View className="-mx-2 flex-row items-center justify-between">
            <IconButton
              icon={ChevronLeft}
              label="Back"
              color={INK}
              onPress={goBack}
            />
            {bestScore !== undefined && (
              <Text className="pr-2 text-[15px] font-medium text-ink">
                Best score {bestScore.toFixed(0)}%
              </Text>
            )}
          </View>
          <View className="gap-[7px]">
            <Text
              role="heading"
              aria-level={1}
              className={cn(
                "font-bold tracking-tight text-ink",
                trick.title.length > 30
                  ? "text-[27px] leading-[30px]"
                  : "text-[31px] leading-[34px]",
              )}
            >
              {trick.title}
            </Text>
            <Maths size={17} color={INK}>
              {idea}
            </Maths>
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
                  }}
                  className={cn(
                    "h-10 justify-center rounded-xl border-2 border-ink px-3.5 active:opacity-70",
                    i === current && "bg-ink",
                  )}
                >
                  <Maths
                    size={15}
                    weight={600}
                    color={i === current ? "#fff" : INK}
                  >
                    {label ?? ""}
                  </Maths>
                </Pressable>
              ))}
            </View>
          )}
          {problem && (
            <Maths
              size={problemSize(problem)}
              weight={700}
              color={INK}
              align="center"
              lineHeight={1.15}
            >
              {problem}
            </Maths>
          )}
          <Lead section={section} />
          {section.rightToLeft && (
            <View className="flex-row items-center justify-center gap-2">
              <ArrowLeft size={20} strokeWidth={2.4} color={INK} />
              <Text className="text-[15px] font-medium text-ink">
                Write the answer from right to left
              </Text>
            </View>
          )}
        </View>
      }
      footer={<Footer onPractice={onPractice} onQuiz={onQuiz} />}
    >
      {/* A new key puts covered charts and open rows back as they were. */}
      <Explanation key={current} section={section} />
    </SplitPage>
  );
}

const Footer = ({
  onPractice,
  onQuiz,
}: Pick<TrickScreenProps, "onPractice" | "onQuiz">) => {
  // On a laptop the buttons stand on coral.
  const wide = useWideScreen();
  return (
    <View className="flex-row gap-2.5">
      <Button
        look={wide ? "white" : "coral"}
        className="flex-[1.35] px-2"
        onPress={onPractice}
      >
        Practice, no clock
      </Button>
      <Button
        look={wide ? "ink" : "strong"}
        className="flex-1 px-2"
        onPress={onQuiz}
      >
        Quiz, 5:00
      </Button>
    </View>
  );
};
