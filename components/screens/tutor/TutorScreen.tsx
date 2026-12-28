import { ComponentRef, useEffect, useRef, useState } from "react";
import { messageFor, TournamentRefusal } from "~/api/tournaments";
import { TutorChat, useSay, useTutor } from "~/api/tutor";
import { SectionBar } from "~/components/screens/sections/SectionBar";
import { FORMS } from "~/components/ui/BandPage";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { Loading } from "~/components/ui/Loading";
import { Appear, PageFade, Pulse } from "~/components/ui/motion";
import { Text } from "~/components/ui/Text";
import useKnownAccess from "~/hooks/use-known-access";
import useStatusBar from "~/hooks/use-status-bar";
import useWideScreen from "~/hooks/use-wide-screen";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { Menu } from "lucide-react-native";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AskParent } from "./AskParent";
import { ChatDrawer } from "./ChatDrawer";
import { ChatList } from "./ChatList";
import { ChatPlaceholder } from "./ChatPlaceholder";
import { Carried, Said, TutorSaid } from "./Message";
import { SayBox } from "./SayBox";
import { TurnedOff } from "./TurnedOff";
import { TutorIntro } from "./TutorIntro";

import type { ChosenPhoto } from "~/lib/photo";

const COLUMN = "mx-auto w-full max-w-[640px] px-4";

const Conversation = ({
  chat,
  isLoading,
  isReady,
  canSend,
  takeCarried,
  onNew,
  onSaid,
  onMenu,
}: {
  /** Null for a new one. */
  chat: TutorChat | null;
  /** While an earlier one is on its way. */
  isLoading: boolean;
  isReady: boolean;
  /** Not before the server has answered for the first time. */
  canSend: boolean;
  /** What a new one starts with. */
  takeCarried: () => Carried | null;
  onNew: (carried?: Carried) => void;
  /** With the id of the conversation. */
  onSaid: (id: string) => void;
  onMenu: () => void;
}) => {
  const wide = useWideScreen();
  const insets = useSafeAreaInsets();
  const say = useSay();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const waiting = say.isPending ? say.variables : null;
  // Scrolls only to what is new.
  const newest = [chat?.id, chat?.messages.length, say.status].join();
  const shown = useRef("");
  const shownAt = useRef(0);
  const isOpen = useRef(false);
  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);

  const send = async (text: string, photo: ChosenPhoto | null) => {
    try {
      const { id } = await say.mutateAsync({
        chat: chat?.id ?? null,
        text,
        photo,
      });
      // Someone may have gone to another problem before the answer came.
      if (isOpen.current) onSaid(id);
      return true;
    } catch {
      return false;
    }
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-page"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {!wide && (
        <View className="bg-coral" style={{ paddingTop: insets.top }}>
          <View
            className={`${COLUMN} min-h-[60px] flex-row items-center gap-1 py-2`}
          >
            <IconButton
              icon={Menu}
              label="Menu"
              color="#121014"
              className="-ml-2"
              onPress={onMenu}
            />
            <Text
              role="heading"
              aria-level={1}
              className="flex-1 text-[22px] leading-7 text-ink font-bold"
            >
              Math tutor
            </Text>
            {!!chat && (
              <Button
                small
                look="tile"
                disabled={say.isPending}
                onPress={() => {
                  say.reset();
                  onNew();
                }}
              >
                New chat
              </Button>
            )}
          </View>
        </View>
      )}
      <ScrollView
        ref={scroller}
        className="flex-1"
        {...FORMS}
        onContentSizeChange={() => {
          // A photo or drawing may come a little later and push the end down.
          if (shown.current === newest && Date.now() - shownAt.current > 1500)
            return;
          if (shown.current !== newest) shownAt.current = Date.now();
          shown.current = newest;
          // An earlier conversation opens at its end. Only new words move it there.
          scroller.current?.scrollToEnd({ animated: say.status !== "idle" });
        }}
      >
        <View className={`${COLUMN} gap-6 py-6`}>
          {isLoading && <ChatPlaceholder />}
          {!chat && !isLoading && !waiting && (
            <View className="gap-2 py-6">
              <Text className="text-[26px] leading-8 font-bold">
                What are you working on?
              </Text>
              <Text className="text-[17px] leading-6 text-soft">
                {isReady
                  ? "Type a problem, or add a photo of it. We’ll solve it together."
                  : "The tutor isn’t connected to an AI model yet, so it can’t answer."}
              </Text>
            </View>
          )}
          {!!chat && (
            <Appear key={chat.id} from="still" when={say.status === "idle"}>
              <View className="gap-6">
                {chat.messages.map((message, index) =>
                  message.who === "student" ? (
                    <Said
                      key={index}
                      text={message.text}
                      hasPhoto={message.has_photo}
                      photoId={message.photo}
                    />
                  ) : (
                    <TutorSaid
                      key={index}
                      message={message}
                      photo={
                        index === chat.messages.length - 1
                          ? say.variables?.photo
                          : undefined
                      }
                      isNew={
                        say.isSuccess && index === chat.messages.length - 1
                      }
                      onNewChat={onNew}
                    />
                  ),
                )}
              </View>
            </Appear>
          )}
          {waiting && (
            <>
              <Said
                text={waiting.text}
                hasPhoto={!!waiting.photo}
                photo={waiting.photo?.small}
              />
              <Appear key="waiting" delay={400}>
                <Pulse>
                  <Text role="status" className="text-[17px] text-soft">
                    {chat ? "Thinking…" : "Reading your problem…"}
                  </Text>
                </Pulse>
              </Appear>
            </>
          )}
          {say.error && (
            <Text role="alert" className="font-semibold">
              {messageFor(say.error)}
            </Text>
          )}
        </View>
      </ScrollView>
      <View style={{ paddingBottom: Math.max(insets.bottom, 12) }}>
        <View className={`${COLUMN} gap-2 pt-2`}>
          <SayBox
            placeholder={
              chat || isLoading ? "Your answer or question" : "Type a problem"
            }
            disabled={say.isPending || !canSend}
            takeCarried={takeCarried}
            onSay={send}
          />
          <Text className="text-center text-[13px] leading-[18px] text-soft">
            This is an AI and can be wrong. Leave out names and photos of
            people.
          </Text>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

/**
 * Its address without a chat is always a new one (the owner's wish, December 2026).
 */
export function TutorScreen() {
  const { chat } = useLocalSearchParams<{ chat?: string }>();
  const router = useRouter();
  const wide = useWideScreen();
  useStatusBar("coral");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // A new number starts the conversation's part of the page afresh.
  const [visit, setVisit] = useState(0);
  // The one that began here gets its address with the first answer, and just goes on.
  const [begun, setBegun] = useState<string>();
  const [before, setBefore] = useState(chat);
  if (chat !== before) {
    setBefore(chat);
    if (!chat || chat !== begun) setVisit(visit + 1);
  }
  const carried = useRef<Carried | null>(null);
  const { data, error, refetch } = useTutor(chat);
  const access = useKnownAccess(data?.access);
  // Such as an address of someone else's chat.
  if (chat && error instanceof TournamentRefusal)
    return <Redirect href="/tutor" />;
  if (access === "member" && !error) return <TutorIntro />;
  if (data?.access === "permission")
    return data.is_off ? (
      <TurnedOff />
    ) : (
      <AskParent parentEmail={data.parent_email} name={data.name} />
    );

  if (error || access !== "open") {
    return (
      <View className="flex-1 bg-page">
        {(wide || !!error) && <SectionBar />}
        <Loading failed={!!error} onRetry={() => void refetch()} />
      </View>
    );
  }

  const open = data?.access === "open" ? data : undefined;
  const show = (id: string | undefined) => {
    if (id === chat) setVisit(visit + 1);
    else router.setParams({ chat: id });
  };
  const startNew = (first?: Carried) => {
    carried.current = first ?? null;
    show(undefined);
  };
  const names = {
    shown: chat ?? null,
    onNew: () => {
      startNew();
    },
    onChoose: (id: string) => {
      if (id !== chat) show(id);
    },
  };
  const conversation = (
    <Conversation
      key={visit}
      chat={chat ? (open?.chat ?? null) : null}
      isLoading={!!chat && !open}
      isReady={open?.is_ready ?? true}
      canSend={!!open?.is_ready}
      takeCarried={() => {
        // It is for the new one, not for the one that is about to go.
        if (chat) return null;
        const taken = carried.current;
        // The page is made anew when the window gets narrow, and must not send it again.
        carried.current = null;
        return taken;
      }}
      onNew={startNew}
      onSaid={(id) => {
        if (id === chat) return;
        setBegun(id);
        router.setParams({ chat: id });
      }}
      onMenu={() => {
        setIsMenuOpen(true);
      }}
    />
  );
  if (!wide) {
    return (
      <>
        {conversation}
        <ChatDrawer
          {...names}
          open={isMenuOpen}
          onClose={() => {
            setIsMenuOpen(false);
          }}
        />
      </>
    );
  }
  return (
    <View className="flex-1 bg-page">
      <SectionBar />
      <PageFade>
        <View className="flex-1 flex-row">
          <ChatList {...names} />
          {conversation}
        </View>
      </PageFade>
    </View>
  );
}
