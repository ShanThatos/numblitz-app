import { useTutorChats, useTutorNote } from "~/api/tutor";
import { Button } from "~/components/ui/Button";
import { Appear } from "~/components/ui/motion";
import { Text } from "~/components/ui/Text";
import { byAge } from "~/lib/tutorChats";
import { cn } from "~/lib/utils";
import { Pressable, ScrollView, View } from "react-native";
import { NamesPlaceholder } from "./ChatPlaceholder";
import { NOTE_TITLE } from "./TutorNote";

export interface ChatNamesProps {
  /** The id of the conversation beside it, or null for a new one. */
  shown: string | null;
  onNew: () => void;
  onChoose: (id: string) => void;
  /** Opens what the tutor wrote down about the student. */
  onNote: () => void;
}

/** A button for a new one, and all conversations, the newest first. */
export function ChatNames({ shown, onNew, onChoose, onNote }: ChatNamesProps) {
  const { data, error } = useTutorChats();
  const { data: about } = useTutorNote();
  return (
    <View role="navigation" aria-label="Past chats" className="pb-4">
      <View className="p-4 pb-2">
        <Button small look="outline" onPress={onNew}>
          New chat
        </Button>
      </View>
      {typeof about?.note === "string" && (
        <View className="px-2">
          <Pressable
            role="link"
            className="min-h-11 justify-center rounded-xl px-3 active:opacity-70 web:transition web:duration-150 web:hover:bg-page"
            onPress={onNote}
          >
            <Text className="font-semibold">{NOTE_TITLE}</Text>
          </Pressable>
        </View>
      )}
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
                        {title || "Untitled chat"}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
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
