import {
  ComponentRef,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { messageFor } from "~/api/tournaments";
import { isWaiting, TutorChat, useSay, useTutor } from "~/api/tutor";
import { AccountButton } from "~/components/screens/sections/AccountButton";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { Loading } from "~/components/ui/Loading";
import { Appear, Pulse } from "~/components/ui/motion";
import { Text } from "~/components/ui/Text";
import useKeyboardOpen from "~/hooks/use-keyboard-open";
import useKnownAccess from "~/hooks/use-known-access";
import useStatusBar from "~/hooks/use-status-bar";
import useTopBar from "~/hooks/use-top-bar";
import useWideScreen from "~/hooks/use-wide-screen";
import { useBusy } from "~/lib/busy";
import { Refusal } from "~/lib/requests";
import { randomId } from "~/lib/tutorChats";
import {
  Redirect,
  useIsFocused,
  useLocalSearchParams,
  useRouter,
} from "expo-router";
import { Menu } from "lucide-react-native";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AskParent } from "./AskParent";
import { ChatDrawer } from "./ChatDrawer";
import { ChatList } from "./ChatList";
import { ChatPlaceholder } from "./ChatPlaceholder";
import { Carried, CarryButton, Said, TutorSaid } from "./Message";
import { SayBox } from "./SayBox";
import { TurnedOff } from "./TurnedOff";
import { TutorIntro } from "./TutorIntro";

import type { Photo } from "~/lib/photo";

const isIos = Platform.OS === "ios";
const COLUMN = "mx-auto w-full max-w-[640px] px-4";
/** The room below the newest message (`py-6`), and what stays in sight above it. */
const BELOW = 24;
const ABOVE = 16;

const Conversation = ({
  chat,
  isLoading,
  isReady,
  canSend,
  takeCarried,
  onNew,
  onBegin,
  onSaid,
  onPastChats,
  top,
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
  /** With the id of a new conversation, or undefined if it couldn't begin. */
  onBegin: (id: string | undefined) => void;
  /** With the id of the conversation, once it has an answer. */
  onSaid: (id: string) => void;
  onPastChats: () => void;
  /** How far it begins below the top of the screen. */
  top: number;
}) => {
  const wide = useWideScreen();
  const insets = useSafeAreaInsets();
  // The keyboard covers the bar of sections.
  const isKeyboardOpen = useKeyboardOpen();
  // Its name stays the same when it is sent again, so that it never begins twice.
  const [newId] = useState(randomId);
  const isOpen = useRef(false);
  const say = useSay((id) => {
    if (!chat && isOpen.current) onBegin(id);
  });
  // In the middle of a conversation. Sections stay there when people go to another one.
  useBusy(useIsFocused() && say.status !== "idle");
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const newestAnswer = useRef<ComponentRef<typeof View>>(null);
  const heights = useRef({ page: 0, words: 0 });
  const waiting = isWaiting(chat);
  const last = chat?.messages.at(-1);
  const failed = last?.failed ? last : null;
  // Scrolls only to what is new.
  const newest = [chat?.id, chat?.messages.length, waiting, say.status].join();
  const shown = useRef("");
  const shownAt = useRef(0);
  const settling = useRef<ReturnType<typeof setTimeout>>(undefined);
  const showNewest = (animated: boolean) => {
    const end = () => scroller.current?.scrollToEnd({ animated });
    const answer = newestAnswer.current;
    if (!answer || waiting || failed || say.error) {
      end();
      return;
    }
    answer.measure((_x, _y, _width, height) => {
      const { page, words } = heights.current;
      const start = words - BELOW - height - ABOVE;
      // One that is longer than the page is read from its start, where it names the topic.
      if (page && start < words - page)
        scroller.current?.scrollTo({ y: Math.max(0, start), animated });
      else end();
    });
  };
  // Before the box below sends what a new conversation starts with, or the page stays empty until the answer.
  useLayoutEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
      clearTimeout(settling.current);
    };
  }, []);

  // The keyboard takes half of the screen, and the newest words would be under it. While it still
  // moves, iOS works out the end with the old height.
  useEffect(() => {
    const subscription = Keyboard.addListener("keyboardDidShow", () => {
      scroller.current?.scrollToEnd({ animated: true });
    });
    return () => {
      subscription.remove();
    };
  }, []);

  const send = async (text: string, photo: Photo | null) => {
    const id = chat?.id ?? newId;
    const isKept = await say
      .mutateAsync({ id, isNew: !chat, text, photo })
      .then(
        () => true,
        () => say.isKept(id),
      );
    // Someone may have gone to another problem before the answer came.
    if (isOpen.current) {
      if (isKept) onSaid(id);
      else if (!chat) onBegin(undefined);
    }
    return isKept;
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-page"
      behavior={isIos ? "padding" : undefined}
      keyboardVerticalOffset={top}
    >
      {!wide && (
        <View className="bg-coral" style={{ paddingTop: insets.top }}>
          <View
            className={`${COLUMN} min-h-[60px] flex-row items-center gap-1 py-2`}
          >
            <IconButton
              icon={Menu}
              label="Past Chats"
              color="#121014"
              className="-ml-2"
              onPress={onPastChats}
            />
            <Text
              role="heading"
              aria-level={1}
              className="flex-1 text-[22px] leading-7 text-ink font-bold"
            >
              Math Tutor
            </Text>
            {!chat && !isLoading && (
              <AccountButton color="#121014" className="-mr-2.5" />
            )}
            {!!chat && (
              <Button
                small
                look="tile"
                onPress={() => {
                  onNew();
                }}
              >
                New Chat
              </Button>
            )}
          </View>
        </View>
      )}
      <ScrollView
        ref={scroller}
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={isIos ? "on-drag" : "none"}
        onScrollBeginDrag={() => {
          clearTimeout(settling.current);
        }}
        onLayout={({ nativeEvent }) => {
          heights.current.page = nativeEvent.layout.height;
        }}
        onContentSizeChange={(_width, height) => {
          heights.current.words = height;
          // A photo or drawing may come a little later and push the end down.
          if (shown.current === newest && Date.now() - shownAt.current > 1500)
            return;
          if (shown.current !== newest) shownAt.current = Date.now();
          shown.current = newest;
          // An earlier conversation opens at its newest words. Only new ones move it there.
          const animated = say.status !== "idle";
          showNewest(animated);
          if (!isIos) return;
          // Once more when nothing moves. The first can go too far, because the box below and the
          // words that wait for an answer are still about to change their height.
          clearTimeout(settling.current);
          settling.current = setTimeout(() => {
            showNewest(animated);
          }, 600);
        }}
      >
        <View className={`${COLUMN} gap-6 py-6`}>
          {isLoading && <ChatPlaceholder />}
          {!chat && !isLoading && (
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
                    <View
                      key={index}
                      ref={
                        index === chat.messages.length - 1
                          ? newestAnswer
                          : undefined
                      }
                      collapsable={false}
                    >
                      <TutorSaid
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
                    </View>
                  ),
                )}
              </View>
            </Appear>
          )}
          {waiting && (
            <Appear key="waiting" delay={400}>
              <Pulse>
                <Text role="status" className="text-[17px] text-soft">
                  {chat?.messages.length === 1
                    ? "Reading your problem…"
                    : "Thinking…"}
                </Text>
              </Pulse>
            </Appear>
          )}
          {(!!failed || say.error) && !waiting && (
            <Text role="alert" className="font-semibold">
              {say.error ? messageFor(say.error) : "The tutor didn’t answer."}
            </Text>
          )}
          {failed && (
            <CarryButton
              asked={failed}
              photo={say.variables?.photo ?? null}
              onPress={({ text, photo }) => void send(text, photo)}
            >
              Send Again
            </CarryButton>
          )}
        </View>
      </ScrollView>
      <View
        style={{ paddingBottom: 12 + (isKeyboardOpen ? 0 : insets.bottom) }}
      >
        <View className={`${COLUMN} gap-2 pt-2`}>
          <SayBox
            placeholder={
              chat || isLoading ? "Your answer or question" : "Type a problem"
            }
            disabled={say.isPending || waiting || !canSend}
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
  const hasTopBar = useTopBar();
  const insets = useSafeAreaInsets();
  const { chat } = useLocalSearchParams<{ chat?: string }>();
  const router = useRouter();
  const wide = useWideScreen();
  useStatusBar("coral");
  const [isListOpen, setIsListOpen] = useState(false);
  // On a wide iPad the conversation begins below it.
  const [headerHeight, setHeaderHeight] = useState(0);
  // A new number starts the conversation's part of the page afresh.
  const [visit, setVisit] = useState(0);
  // The one that began here. It gets its address with the first answer, and just goes on.
  const [begun, setBegun] = useState<string>();
  const [before, setBefore] = useState(chat);
  const startVisit = () => {
    setVisit(visit + 1);
    setBegun(undefined);
  };
  const shown = chat ?? begun;
  if (chat !== before) {
    setBefore(chat);
    if (!chat || chat !== begun) startVisit();
  }
  const carried = useRef<Carried | null>(null);
  const { data, error, refetch } = useTutor(shown);
  const access = useKnownAccess(data?.access);
  // Such as an address of someone else's chat.
  if (chat && error instanceof Refusal) return <Redirect href="/tutor" />;
  if (access === "member" && !error) return <TutorIntro />;
  if (data?.access === "permission")
    return data.is_off ? <TurnedOff /> : <AskParent name={data.name} />;

  if (error || access !== "open") {
    return (
      <View className="flex-1 bg-page">
        <Loading failed={!!error} onRetry={() => void refetch()} />
      </View>
    );
  }

  const open = data?.access === "open" ? data : undefined;
  const show = (id: string | undefined) => {
    if (id === chat) startVisit();
    else router.setParams({ chat: id });
  };
  const startNew = (first?: Carried) => {
    carried.current = first ?? null;
    show(undefined);
  };
  const names = {
    shown: shown ?? null,
    onNew: () => {
      startNew();
    },
    onChoose: (id: string) => {
      if (id !== shown) show(id);
    },
    onClear: () => {
      router.push("/tutor/clear");
    },
  };
  const conversation = (
    <Conversation
      key={visit}
      chat={shown ? (open?.chat ?? null) : null}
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
      onBegin={setBegun}
      onSaid={(id) => {
        if (id !== chat) router.setParams({ chat: id });
      }}
      onPastChats={() => {
        Keyboard.dismiss();
        setIsListOpen(true);
      }}
      top={wide ? headerHeight : 0}
    />
  );
  if (!wide) {
    return (
      <ChatDrawer
        {...names}
        open={isListOpen}
        onOpen={() => {
          setIsListOpen(true);
        }}
        onClose={() => {
          setIsListOpen(false);
        }}
        conversation={conversation}
      />
    );
  }
  return (
    <View className="flex-1 bg-page">
      {!hasTopBar && (
        <View
          className="bg-coral"
          style={{ paddingTop: insets.top }}
          onLayout={({ nativeEvent }) => {
            setHeaderHeight(nativeEvent.layout.height);
          }}
        >
          <View className="min-h-[60px] flex-row items-center py-2 pl-5 pr-3">
            <Text
              role="heading"
              aria-level={1}
              className="flex-1 text-[22px] leading-7 text-ink font-bold"
            >
              Math Tutor
            </Text>
            <AccountButton color="#121014" />
          </View>
        </View>
      )}
      <View className="flex-1 flex-row">
        <ChatList {...names} />
        {conversation}
      </View>
    </View>
  );
}
