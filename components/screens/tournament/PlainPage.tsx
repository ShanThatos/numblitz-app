import { ReactNode } from "react";
import { IconButton } from "~/components/ui/IconButton";
import { SplitPage } from "~/components/ui/SplitPage";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import { ChevronLeft } from "lucide-react-native";
import { View } from "react-native";

/** A page with only a title in its coral part. */
export function PlainPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const goBack = useGoBack("/tournament");
  return (
    <SplitPage
      panel={
        <View className="gap-3">
          <View className="-ml-2 flex-row">
            <IconButton
              icon={ChevronLeft}
              label="Back"
              color="#121014"
              onPress={goBack}
            />
          </View>
          <Text
            role="heading"
            aria-level={1}
            className="text-[33px] leading-[38px] tracking-tight text-ink font-bold"
          >
            {title}
          </Text>
        </View>
      }
    >
      <View className="max-w-[440px] gap-5">{children}</View>
    </SplitPage>
  );
}
