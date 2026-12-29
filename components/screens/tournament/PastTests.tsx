import { useState } from "react";
import { Button } from "~/components/ui/Button";
import { LinkRows } from "~/components/ui/LinkRows";
import { Text } from "~/components/ui/Text";
import { View } from "react-native";

interface PastTest {
  entry: string;
  subject: string;
  date: string;
  score: number;
}

/** The latest tests. Each opens its questions, answers and solutions. */
export const PastTests = ({
  title,
  tests,
  shown: first = 5,
}: {
  title: string;
  /** Newest first. */
  tests: PastTest[];
  /** More would push the rest of the page out of sight. */
  shown?: number;
}) => {
  const [isAll, setIsAll] = useState(false);
  const shown = isAll ? tests : tests.slice(0, first);
  return (
    <View className="gap-2.5">
      <Text role="heading" aria-level={2} className="text-xl font-bold">
        {title}
      </Text>
      <LinkRows
        rows={shown.map(({ entry, subject, date, score }) => ({
          key: entry,
          title: subject,
          note: date,
          value: `${score.toString()} points`,
          href: `/tournament/results?entry=${entry}`,
        }))}
      />
      {tests.length > shown.length && (
        <Button
          look="outline"
          onPress={() => {
            setIsAll(true);
          }}
        >
          {`Show All ${tests.length.toString()}`}
        </Button>
      )}
    </View>
  );
};
