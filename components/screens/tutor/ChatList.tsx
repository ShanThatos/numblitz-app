import { useTutorChats } from "~/api/tutor";
import { Button } from "~/components/ui/Button";
import { Appear } from "~/components/ui/motion";
import { Text } from "~/components/ui/Text";
import { byAge } from "~/lib/tutorChats";
import { cn } from "~/lib/utils";
import { Pressable, ScrollView, View } from "react-native";
import { NamesPlaceholder } from "./ChatPlaceholder";

export interface ChatNamesProps {
  /** The id of the conversation beside it, or null for a new one. */
  shown: string | null;
  onNew: () => void;
  onChoose: (id: string) => void;
  /** Opens the page that asks whether to delete everything. */
  onClear: () => void;
}

/** A button for a new one, and all conversations, the newest first. */
export function ChatNames({ shown, onNew, onChoose, onClear }: ChatNamesProps) {
  const { data, error } = useTutorChats();
  return (
    <View role="navigation" aria-label="Past Chats" className="pb-4">
      <View className="p-4 pb-2">
        <Button small look="outline" onPress={onNew}>
          New Chat
        </Button>
      </View>
      {!data && !error && <NamesPlaceholder />}
      {data && (
        <Appear from="still">
          <View className="px-2">
            {byAge(data).map(({ name, chats }) => (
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
                        className={cn(
                          "py-2 leading-5",
                          isShown && "font-semibold",
                        )}
                      >
                        {title || "Untitled Chat"}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
            {data.length > 0 && (
              <Pressable
                role="link"
                className="mt-4 min-h-11 justify-center rounded-xl px-3 active:opacity-70 web:transition web:duration-150 web:hover:bg-page"
                onPress={onClear}
              >
                <Text className="text-[15px] text-soft">Clear Tutor Data</Text>
              </Pressable>
            )}
          </View>
        </Appear>
      )}
    </View>
  );
}

/** Beside the conversation on a laptop. */
export const ChatList = (props: ChatNamesProps) => (
  <ScrollView className="w-[288px] grow-0 border-r border-line bg-card">
    <ChatNames {...props} />
  </ScrollView>
);
