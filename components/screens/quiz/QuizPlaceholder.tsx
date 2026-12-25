import { IconButton } from "~/components/ui/IconButton";
import { Placeholder } from "~/components/ui/motion";
import useQuizSpace from "~/hooks/use-quiz-space";
import useStatusBar from "~/hooks/use-status-bar";
import { cn } from "~/lib/utils";
import { X } from "lucide-react-native";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const WHITE = "bg-[rgba(255,255,255,0.55)]";

/** The quiz while its problems are on their way: the same places, still empty. */
export function QuizPlaceholder({ onLeave }: { onLeave: () => void }) {
  useStatusBar("coral");
  const insets = useSafeAreaInsets();
  const { sideways, hasKeyboard, keyHeight } = useQuizSpace();
  return (
    <View
      className="flex-1 bg-coral"
      style={{
        paddingTop: insets.top,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      <View
        className="flex-row px-2"
        style={{ paddingVertical: sideways ? 0 : 6 }}
      >
        <IconButton icon={X} label="Leave" color="#121014" onPress={onLeave} />
      </View>
      <Placeholder style={{ flex: 1 }}>
        <View className="mx-4 h-2.5 rounded bg-[rgba(18,16,20,0.18)]" />
        <View className={cn("flex-1", sideways && "flex-row")}>
          <View className="flex-1 items-center justify-center gap-5">
            <View className={cn("h-11 w-44 rounded-2xl", WHITE)} />
            <View className={cn("h-[68px] w-[270px] rounded-[18px]", WHITE)} />
          </View>
          {!hasKeyboard && (
            <View
              className={cn(
                "mx-auto w-full max-w-[560px] gap-2 px-3",
                sideways && "max-w-[50%] justify-center",
              )}
              style={{ paddingBottom: Math.max(insets.bottom, 12) }}
            >
              {Array.from({ length: sideways ? 3 : 4 }, (_, row) => (
                <View key={row} className="flex-row gap-2">
                  {Array.from({ length: sideways ? 4 : 3 }, (_, key) => (
                    <View
                      key={key}
                      className={cn("flex-1 rounded-[15px]", WHITE)}
                      style={{ height: keyHeight }}
                    />
                  ))}
                </View>
              ))}
            </View>
          )}
        </View>
      </Placeholder>
    </View>
  );
}
