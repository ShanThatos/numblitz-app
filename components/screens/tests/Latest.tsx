import { ComponentProps } from "react";
import { Button } from "~/components/ui/Button";
import { LinkRows } from "~/components/ui/LinkRows";
import { Text } from "~/components/ui/Text";
import { Href, useRouter } from "expo-router";
import { View } from "react-native";

const SHOWN = 3;

export const Latest = ({
  title,
  rows,
  all,
}: {
  title: string;
  rows: ComponentProps<typeof LinkRows>["rows"];
  all: Href;
}) => {
  const router = useRouter();
  return (
    <View className="gap-2.5">
      <Text role="heading" aria-level={2} className="text-xl font-bold">
        {title}
      </Text>
      <LinkRows rows={rows.slice(0, SHOWN)} />
      {rows.length > SHOWN && (
        <Button
          small
          look="outline"
          aria-label={`See All ${rows.length.toString()}: ${title}`}
          onPress={() => {
            router.push(all);
          }}
        >
          {`See All ${rows.length.toString()}`}
        </Button>
      )}
    </View>
  );
};
