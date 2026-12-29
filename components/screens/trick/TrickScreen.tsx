import { useState } from "react";
import { Trick } from "~/api/tricks";
import { MathText } from "~/components/math/MathText";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { Appear } from "~/components/ui/motion";
import { SplitPage } from "~/components/ui/SplitPage";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import useWideScreen from "~/hooks/use-wide-screen";
import { cn } from "~/lib/utils";
import { ChevronLeft } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { Explanation } from "./Explanation";
import { Lead } from "./Lead";
import { TrickTitle } from "./TrickTitle";

const INK = "#121014";

interface TrickScreenProps {
  trick: Trick;
  /** Counted from 0. */
  firstTab?: number;
  bestScore?: number;
  /** Practice and quizzes are for members, and this person isn't one. */
  isLocked: boolean;
  onPractice: () => void;
  onQuiz: () => void;
  /** For a member who isn't signed in on this device. */
  onSignIn?: () => void;
  onSeeMembership: () => void;
  onRefresh: () => void;
}

export default function TrickScreen({
  trick,
  firstTab = 0,
  bestScore,
  isLocked,
  onPractice,
  onQuiz,
  onSignIn,
  onSeeMembership,
  onRefresh,
}: TrickScreenProps) {
  const goBack = useGoBack("/");
  const { idea, sections } = trick.lesson;
  const [current, setCurrent] = useState(sections[firstTab] ? firstTab : 0);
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
                  }}
                  className={cn(
                    "h-10 justify-center rounded-xl border-2 border-deep px-3.5 active:scale-[0.98] active:opacity-70 web:transition web:duration-150",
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
          <Appear key={current} from="still">
            <Lead section={section} />
          </Appear>
        </View>
      }
      footer={
        isLocked ? (
          <LockedFooter {...{ onSignIn, onSeeMembership }} />
        ) : (
          <Footer timed={trick.timed} onPractice={onPractice} onQuiz={onQuiz} />
        )
      }
    >
      {/* A new key puts covered charts and open rows back as they were. */}
      <Appear key={current}>
        <Explanation section={section} />
      </Appear>
    </SplitPage>
  );
}

/** The explanation is open to everyone. Practice is not. */
const LockedFooter = ({
  onSignIn,
  onSeeMembership,
}: Pick<TrickScreenProps, "onSignIn" | "onSeeMembership">) => {
  const wide = useWideScreen();
  return (
    <View className="gap-2.5">
      <Text className={cn("text-[15px] leading-[21px]", wide && "text-ink")}>
        Practice and quizzes on this topic come with a NumBlitz membership.
      </Text>
      <View className="flex-row gap-2.5">
        {onSignIn && (
          <Button
            look={wide ? "tile" : "outline"}
            className="flex-1 px-2"
            onPress={onSignIn}
          >
            Sign In
          </Button>
        )}
        <Button
          look={wide ? "deep" : "strong"}
          className="flex-[2] px-2"
          onPress={onSeeMembership}
        >
          See the Membership
        </Button>
      </View>
    </View>
  );
};

const Footer = ({
  timed,
  onPractice,
  onQuiz,
}: Pick<TrickScreenProps, "onPractice" | "onQuiz"> & { timed: boolean }) => {
  // On a laptop the buttons stand on coral.
  const wide = useWideScreen();
  const main = wide ? "deep" : "strong";
  const other = wide ? "tile" : "outline";
  return (
    <View className="flex-row gap-2.5">
      <Button
        // Without a clock, learning comes first.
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
