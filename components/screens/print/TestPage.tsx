import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Subject } from "~/api/tournaments";
import { useTricks } from "~/api/tricks";
import { ProblemText } from "~/components/math/ProblemText";
import { written } from "~/components/screens/results/Review";
import { Solutions } from "~/components/screens/results/WorkedSteps";
import { Drawer, Turn } from "~/components/ui/motion";
import { PlainPage } from "~/components/ui/PlainPage";
import { SectionLink } from "~/components/ui/SectionLink";
import { Text } from "~/components/ui/Text";
import { useLevel } from "~/lib/level";
import { otherTestPage, TEST_PAGES } from "~/lib/site/testPages";
import { useColors } from "~/lib/theme";
import { trickPath } from "~/lib/trickPage";
import { cn } from "~/lib/utils";
import { Link } from "expo-router";
import { Check, ChevronDown } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { loadSample, SampleTest } from "./FullTests";

const Heading = ({ children }: { children: string }) => (
  <Text role="heading" aria-level={2} className="text-xl font-bold">
    {children}
  </Text>
);

/** A few questions of the free sample. Each opens to show its answer and steps. */
const Questions = ({ subject }: { subject: Subject }) => {
  const { level } = useLevel();
  const colors = useColors();
  const { data: tricks } = useTricks();
  const { data: sample } = useQuery({
    queryKey: ["sample-test", subject, level],
    queryFn: () => loadSample(subject, level),
    staleTime: Infinity,
  });
  const [open, setOpen] = useState<number>();
  if (!sample) return null;
  return (
    <View className="gap-3">
      <Heading>Try a Few Questions</Heading>
      <View className="overflow-hidden rounded-[18px] border border-line bg-card">
        {TEST_PAGES[subject].questions[level].map((at, i) => {
          const question = sample.questions[at];
          const solutions = sample.solutions?.[at];
          const topic = tricks?.find(({ name }) => name === question.name);
          const isOpen = open === at;
          return (
            <View
              key={at}
              className={cn("px-4", i > 0 && "border-t border-line")}
            >
              <Pressable
                role="button"
                aria-expanded={isOpen}
                className="min-h-[56px] flex-row items-center gap-3 py-2.5 active:opacity-70"
                onPress={() => {
                  setOpen(isOpen ? undefined : at);
                }}
              >
                <View className="flex-1">
                  <ProblemText
                    size={(width) => (width > 11 ? 17 : 21)}
                    weight={700}
                  >
                    {question.question}
                  </ProblemText>
                </View>
                <Turn on={isOpen}>
                  <ChevronDown size={20} color={colors.fg} />
                </Turn>
              </Pressable>
              <Drawer open={isOpen}>
                <View className="gap-4 pb-4 pt-1">
                  {solutions && (
                    <Solutions
                      solutions={solutions}
                      problem={question.question}
                    />
                  )}
                  <View className="flex-row items-center justify-between gap-3 border-t border-line pt-3">
                    <Text className="text-soft">Answer</Text>
                    <View className="shrink">
                      <ProblemText size={21} weight={700} align="right">
                        {written(
                          {
                            ...question,
                            choices: question.choices ?? undefined,
                          },
                          question.answer,
                        )}
                      </ProblemText>
                    </View>
                  </View>
                  {topic && (
                    <Text>
                      <Link href={trickPath(topic)} className="underline">
                        {`Learn ${topic.title}`}
                      </Link>
                    </Text>
                  )}
                </View>
              </Drawer>
            </View>
          );
        })}
      </View>
    </View>
  );
};

/** What one kind of test is like, with the free samples. For families who search for such a test. */
export const TestPage = ({ subject }: { subject: Subject }) => {
  const colors = useColors();
  const { title, intro, rules } = TEST_PAGES[subject];
  const other = otherTestPage(subject);
  return (
    <PlainPage title={title} parent="/tests" isText>
      <View className="gap-5">
        <Text className="text-lg leading-7">{intro}</Text>
        <SampleTest subject={subject} />
      </View>
      <Questions key={subject} subject={subject} />
      <View className="gap-3">
        <Heading>How the Test Works</Heading>
        {rules.map((rule) => (
          <View key={rule} className="flex-row gap-2.5">
            <View className="pt-[3px]">
              <Check size={18} strokeWidth={3} color={colors.fg} />
            </View>
            <Text className="flex-1 leading-6">{rule}</Text>
          </View>
        ))}
      </View>
      <View className="gap-3">
        <Heading>More Practice</Heading>
        <Text className="text-lg">
          <Link href={other.path} className="underline">
            {other.title}
          </Link>
        </Text>
        {(
          [
            ["/", "Every Topic, Explained Step by Step"],
            ["/tournament", "Weekly Virtual Competitions"],
          ] as const
        ).map(([href, name]) => (
          <Text key={href} className="text-lg">
            <SectionLink href={href} className="underline">
              {name}
            </SectionLink>
          </Text>
        ))}
      </View>
    </PlainPage>
  );
};
