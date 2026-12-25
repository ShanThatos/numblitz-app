import { ReactNode } from "react";
import useGoBack from "~/hooks/use-go-back";
import { cn } from "~/lib/utils";
import { Href } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { View } from "react-native";
import { IconButton } from "./IconButton";
import { SplitPage } from "./SplitPage";
import { Text } from "./Text";

/** A page with only a title in its coral part. */
export function PlainPage({
  title,
  parent = "/tournament",
  className,
  children,
}: {
  title: string;
  /** Where Back leads when this page was opened from a link. */
  parent?: Href;
  className?: string;
  children: ReactNode;
}) {
  const goBack = useGoBack(parent);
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
      <View className={cn("max-w-[440px] gap-5", className)}>{children}</View>
    </SplitPage>
  );
}
