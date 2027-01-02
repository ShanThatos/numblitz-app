import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Suggestion } from "~/api/suggestion";
import { Maths } from "~/components/math/Maths";
import { Icon } from "~/components/ui/Icon";
import { Text } from "~/components/ui/Text";
import { INK } from "~/lib/colors";
import { trickPath } from "~/lib/trickPage";
import { cn } from "~/lib/utils";
import { Link } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Pressable, View } from "react-native";

const KEY = "suggests";

/** Holds the card's place, so that the list doesn't jump when the card comes. */
export function SuggestionRoom() {
  const [isNeeded, setIsNeeded] = useState(false);
  useEffect(() => {
    void AsyncStorage.getItem(KEY)
      .catch(() => null)
      .then((kept) => {
        setIsNeeded(!!kept);
      });
  }, []);
  return (
    <View
      aria-hidden
      className={cn(
        "suggestion-room mb-1 h-[60px] rounded-[18px] bg-pale",
        isNeeded ? "flex" : "hidden",
      )}
    />
  );
}

export const useKeepRoom = (isNeeded: boolean | undefined) => {
  useEffect(() => {
    if (isNeeded === undefined) return;
    void (
      isNeeded ? AsyncStorage.setItem(KEY, "1") : AsyncStorage.removeItem(KEY)
    ).catch(console.error);
  }, [isNeeded]);
};

export const SuggestionCard = ({
  suggestion: { trick, why },
  large,
}: {
  suggestion: Suggestion;
  large?: boolean;
}) => (
  <Link href={trickPath(trick)} asChild>
    <Pressable
      aria-label={`${why}. ${trick.title}`}
      className="mb-1 flex-row items-center gap-2 rounded-[18px] bg-strong py-2.5 pr-2.5 pl-3.5 active:scale-[0.98] active:opacity-70 web:transition web:duration-150"
    >
      <View className={cn("flex-1", !large && "flex-row items-center gap-2")}>
        <View className={cn("gap-0.5", !large && "flex-1")}>
          <Text className="text-sm leading-[18px] text-onstrong">{why}</Text>
          <Text className="font-bold leading-5 text-onstrong">
            {trick.title}
          </Text>
        </View>
        <View className={large ? "pt-1" : "max-w-[45%]"}>
          <Maths size={16} weight={700} color={INK}>
            {trick.example}
          </Maths>
        </View>
      </View>
      <Icon
        as={ChevronRight}
        size={20}
        strokeWidth={2.4}
        className="text-ink"
      />
    </Pressable>
  </Link>
);
