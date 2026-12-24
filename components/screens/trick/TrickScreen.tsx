import { useState } from "react";
import { Trick } from "~/api/tricks";
import { MathText } from "~/components/math/MathText";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { SplitPage } from "~/components/ui/SplitPage";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import useWideScreen from "~/hooks/use-wide-screen";
import { cn } from "~/lib/utils";
import { ChevronLeft } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { Explanation } from "./Explanation";
import { Lead } from "./Lead";

const INK = "#121014";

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
  const { idea, sections } = trick.lesson;
  const [current, setCurrent] = useState(0);
  const section = sections[current] ?? sections[0];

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
              <Text className="pr-2 text-[15px] text-ink font-medium">
                Best score {bestScore.toFixed(0)}%
              </Text>
            )}
          </View>
          <View className="gap-[7px]">
            <Text
              role="heading"
              aria-level={1}
              className={cn(
                "tracking-tight text-ink font-bold",
                trick.title.length > 30
                  ? "text-[27px] leading-[30px]"
                  : "text-[31px] leading-[34px]",
              )}
            >
              {trick.title}
            </Text>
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
                  }}
                  className={cn(
                    "h-10 justify-center rounded-xl border-2 border-ink px-3.5 active:opacity-70",
                    i === current && "bg-ink",
                  )}
                >
                  <MathText
                    size={15}
                    weight={600}
                    color={i === current ? "#fff" : INK}
                  >
                    {label ?? ""}
                  </MathText>
                </Pressable>
              ))}
            </View>
          )}
          <Lead section={section} />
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
