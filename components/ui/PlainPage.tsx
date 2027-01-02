import { ReactNode } from "react";
import useGoBack from "~/hooks/use-go-back";
import { Href } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { View } from "react-native";
import { BandPage } from "./BandPage";
import { IconButton } from "./IconButton";
import { Text } from "./Text";

export function PlainPage({
  title,
  parent = "/tournament",
  hasBack = true,
  isText = false,
  children,
}: {
  title: string;
  parent?: Href;
  hasBack?: boolean;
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
                iconClassName="text-ink"
                onPress={goBack}
              />
            </View>
          )}
          <Text
            role="heading"
            aria-level={1}
            className="font-bold text-[33px] leading-[38px] tracking-tight text-ink"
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
