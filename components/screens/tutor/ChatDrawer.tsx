import { useTutorChats } from "~/api/tutor";
import { SECTIONS } from "~/components/screens/sections/SectionBar";
import { IconButton } from "~/components/ui/IconButton";
import { Logo } from "~/components/ui/Logo";
import { SidePanel } from "~/components/ui/motion";
import { Text } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { useRouter } from "expo-router";
import { UserRound, X } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChatNames, ChatNamesProps } from "./ChatList";

const PAGES = [
  ...SECTIONS,
  { href: "/profile", name: "Account", icon: UserRound },
] as const;

/** On a phone, over the conversation: the way to the other pages, and all past chats. */
export function ChatDrawer({
  open,
  onClose,
  onNew,
  onChoose,
  ...names
}: ChatNamesProps & { open: boolean; onClose: () => void }) {
  // Asks for them before it is opened, so that they are usually there.
  useTutorChats();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  return (
    <SidePanel open={open} onClose={onClose} closeLabel="Close the menu">
      <View className="flex-1 bg-card">
        <View className="bg-coral" style={{ paddingTop: insets.top }}>
          <View className="min-h-[60px] flex-row items-center gap-2.5 py-2 pl-4 pr-2">
            <Logo size={32} />
            <Text className="flex-1 text-[22px] leading-7 text-ink font-bold">
              NumBlitz
            </Text>
            <IconButton
              icon={X}
              label="Close the menu"
              color={colors.ink}
              onPress={onClose}
            />
          </View>
        </View>
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
        >
          <View
            role="navigation"
            aria-label="Pages"
            className="border-b border-line p-2"
          >
            {PAGES.map(({ href, name, icon: Icon }) => (
              <Pressable
                key={href}
                role="link"
                className="h-11 flex-row items-center gap-3 rounded-xl px-3 active:opacity-70 web:transition web:duration-150 web:hover:bg-page"
                onPress={() => {
                  onClose();
                  router.navigate(href);
                }}
              >
                <Icon size={21} strokeWidth={2.3} color={colors.soft} />
                <Text className="text-[17px] font-medium">{name}</Text>
              </Pressable>
            ))}
          </View>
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
          />
        </ScrollView>
      </View>
    </SidePanel>
  );
}
