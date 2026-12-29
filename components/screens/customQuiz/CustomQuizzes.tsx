import { useState } from "react";
import { CustomQuiz } from "~/api/customQuizzes";
import { MOST_QUIZ_TOPICS } from "~/api/prints";
import { useTricks } from "~/api/tricks";
import { countOf } from "~/components/screens/print/TopicPicker";
import { Button } from "~/components/ui/Button";
import { LinkRows } from "~/components/ui/LinkRows";
import { quizName, scoreOf } from "~/lib/customQuiz";
import { totalOf } from "~/lib/print/pick";
import { View } from "react-native";

/** More would push the rest of the page out of sight. */
const SHOWN = 3;

/** A row for a new one, then those that were saved. Each opens its page. */
export const CustomQuizzes = ({
  quizzes = [],
}: {
  /** The one that was used last comes first. */
  quizzes?: CustomQuiz[];
}) => {
  const { data: tricks } = useTricks();
  const [isAll, setIsAll] = useState(false);
  const shown = isAll ? quizzes : quizzes.slice(0, SHOWN);
  return (
    <View className="gap-2.5">
      <LinkRows
        rows={[
          {
            key: "new",
            title: "New custom quiz",
            note: `Pick up to ${MOST_QUIZ_TOPICS.toString()} topics`,
            href: "/custom-quiz/new",
          },
          ...shown.map(({ id, topics, taken }) => {
            const last = taken.find(({ finished }) => finished);
            return {
              key: id,
              title: quizName(topics, tricks),
              note: countOf(totalOf(topics)),
              value: last && scoreOf(last),
              href: `/custom-quiz?id=${id}` as const,
            };
          }),
        ]}
      />
      {quizzes.length > shown.length && (
        <Button
          look="outline"
          onPress={() => {
            setIsAll(true);
          }}
        >
          {`See all ${quizzes.length.toString()}`}
        </Button>
      )}
    </View>
  );
};
