import { ReactNode } from "react";
import useGoBack from "~/hooks/use-go-back";
import { Href } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { View } from "react-native";
import { BandPage } from "./BandPage";
import { IconButton } from "./IconButton";
import { Text } from "./Text";

/** A page in one column, with only a title in its coral part. */
export function PlainPage({
  title,
  parent = "/tournament",
  hasBack = true,
  isText = false,
  children,
}: {
  title: string;
  /** Where Back leads when this page was opened from a link. */
  parent?: Href;
  /** False where people have to finish something first. */
  hasBack?: boolean;
  /** A long text, which needs a wider column and more room between its parts. */
  isText?: boolean;
  children: ReactNode;
}) {
  const goBack = useGoBack(parent);
  return (
    <BandPage
      width={isText ? "max-w-[672px]" : "max-w-[472px]"}
      panel={
        <View className={hasBack ? "gap-3" : "pt-6"}>
          {hasBack && (
            <View className="-ml-2 flex-row">
              <IconButton
                icon={ChevronLeft}
                label="Back"
                color="#121014"
                onPress={goBack}
              />
            </View>
          )}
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
      <View className={isText ? "gap-8" : "gap-5"}>{children}</View>
    </BandPage>
  );
}
