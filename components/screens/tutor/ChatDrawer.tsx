import { ReactNode } from "react";
import { useTutorChats } from "~/api/tutor";
import { IconButton } from "~/components/ui/IconButton";
import { SidePanel } from "~/components/ui/SidePanel";
import { Text } from "~/components/ui/Text";
import { X } from "lucide-react-native";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChatNames, ChatNamesProps } from "./ChatList";

const PastChats = ({
  onClose,
  onNew,
  onChoose,
  onClear,
  ...names
}: ChatNamesProps & { onClose: () => void }) => {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-card">
      <View className="bg-coral" style={{ paddingTop: insets.top }}>
        <View className="min-h-[60px] flex-row items-center gap-2.5 py-2 pr-2 pl-4">
          <Text className="flex-1 font-bold text-[22px] leading-7 text-ink">
            Past Chats
          </Text>
          <IconButton
            icon={X}
            label="Close past chats"
            iconClassName="text-ink"
            onPress={onClose}
          />
        </View>
      </View>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
      >
        <ChatNames
          {...names}
          onNew={() => {
            onClose();
            onNew();
          }}
          onChoose={(id) => {
            onClose();
            onChoose(id);
          }}
          onClear={() => {
            onClose();
            onClear();
          }}
        />
      </ScrollView>
    </View>
  );
};

export function ChatDrawer({
  open,
  onOpen,
  onClose,
  conversation,
  ...names
}: ChatNamesProps & {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  conversation: ReactNode;
}) {
  useTutorChats();
  return (
    <SidePanel
      open={open}
      onOpen={onOpen}
      onClose={onClose}
      closeLabel="Close past chats"
      page={conversation}
    >
      <PastChats {...names} onClose={onClose} />
    </SidePanel>
  );
}
