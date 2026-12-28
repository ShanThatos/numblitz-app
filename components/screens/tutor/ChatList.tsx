import { useTutorChats } from "~/api/tutor";
import { Button } from "~/components/ui/Button";
import { Text } from "~/components/ui/Text";
import { byAge } from "~/lib/tutorChats";
import { cn } from "~/lib/utils";
import { Pressable, ScrollView, View } from "react-native";

/** Beside the conversation on a laptop: all of them, the newest first. */
export function ChatList({
  shown,
  onNew,
  onChoose,
}: {
  /** The id of the conversation beside it, or null for a new one. */
  shown: string | null;
  onNew: () => void;
  onChoose: (id: string) => void;
}) {
  const { data } = useTutorChats();
  return (
    <View
      role="navigation"
      aria-label="Past chats"
      className="w-[288px] border-r border-line bg-card"
    >
      <View className="p-4 pb-2">
        <Button small look="outline" onPress={onNew}>
          New chat
        </Button>
      </View>
      <ScrollView className="flex-1" contentContainerClassName="px-2 pb-4">
        {byAge(data ?? []).map(({ name, chats }) => (
          <View key={name} className="pt-3">
            <Text className="px-3 pb-1 text-[13px] text-soft font-semibold">
              {name}
            </Text>
            {chats.map(({ id, title }) => {
              const isShown = id === shown;
              return (
                <Pressable
                  key={id}
                  role="button"
                  aria-current={isShown ? "page" : undefined}
                  className={cn(
                    "min-h-11 justify-center rounded-xl px-3 active:opacity-70 web:transition web:duration-150",
                    isShown ? "bg-pale" : "web:hover:bg-page",
                  )}
                  onPress={() => {
                    onChoose(id);
                  }}
                >
                  <Text
                    numberOfLines={2}
                    className={cn("py-2 leading-5", isShown && "font-semibold")}
                  >
                    {title || "Chat"}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
