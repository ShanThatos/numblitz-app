import { ComponentRef, ReactNode, useEffect, useRef, useState } from "react";
import { messageFor, TournamentRefusal } from "~/api/tournaments";
import { TutorChat, useSay, useTutor } from "~/api/tutor";
import { SectionBar } from "~/components/screens/sections/SectionBar";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { Loading } from "~/components/ui/Loading";
import { Appear } from "~/components/ui/motion";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import useKeyboardOpen from "~/hooks/use-keyboard-open";
import useStatusBar from "~/hooks/use-status-bar";
import useWideScreen from "~/hooks/use-wide-screen";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ChevronLeft, History } from "lucide-react-native";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AskParent } from "./AskParent";
import { ChatList } from "./ChatList";
import { Carried, Said, TutorSaid } from "./Message";
import { SayBox } from "./SayBox";
import { TutorIntro } from "./TutorIntro";

import type { ChosenPhoto } from "~/lib/photo";

const isIos = Platform.OS === "ios";
const COLUMN = "mx-auto w-full max-w-[640px] px-4";

const Conversation = ({
  chat,
  isReady,
  top = 0,
  takeCarried,
  onNew,
  onSaid,
}: {
  /** Null for a new one. */
  chat: TutorChat | null;
  isReady: boolean;
  /** How far it begins below the top of the screen. */
  top?: number;
  /** What a new one starts with. */
  takeCarried: () => Carried | null;
  onNew: (carried?: Carried) => void;
  onSaid: () => void;
}) => {
  const wide = useWideScreen();
  const insets = useSafeAreaInsets();
  const isKeyboardOpen = useKeyboardOpen();
  const goBack = useGoBack("/");
  const router = useRouter();
  const say = useSay();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const waiting = say.isPending ? say.variables : null;
  // Scrolls only to what is new.
  const newest = [chat?.id, chat?.messages.length, say.status].join();
  const shown = useRef("");
  const shownAt = useRef(0);
  const settling = useRef<ReturnType<typeof setTimeout>>(undefined);
  const isOpen = useRef(false);
  useEffect(() => {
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

  const send = async (text: string, photo: ChosenPhoto | null) => {
    try {
      await say.mutateAsync({ chat: chat?.id ?? null, text, photo });
      // Someone may have gone to another problem before the answer came.
      if (isOpen.current) onSaid();
      return true;
    } catch {
      return false;
    }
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
              icon={ChevronLeft}
              label="Back"
              color="#121014"
              className="-ml-2"
              onPress={goBack}
            />
            <Text
              role="heading"
              aria-level={1}
              className="flex-1 text-[22px] leading-7 text-ink font-bold"
            >
              Math tutor
            </Text>
            <IconButton
              icon={History}
              label="Past chats"
              color="#121014"
              onPress={() => {
                router.push("/tutor/past");
              }}
            />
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
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={isIos ? "on-drag" : "none"}
        onScrollBeginDrag={() => {
          clearTimeout(settling.current);
        }}
        onContentSizeChange={() => {
          // A photo or drawing may come a little later and push the end down.
          if (shown.current === newest && Date.now() - shownAt.current > 1500)
            return;
          if (shown.current !== newest) shownAt.current = Date.now();
          shown.current = newest;
          scroller.current?.scrollToEnd({ animated: true });
          // Once more when nothing moves. The first can go too far, because the box below and the
          // words that wait for an answer are still about to change their height.
          clearTimeout(settling.current);
          settling.current = setTimeout(() => {
            scroller.current?.scrollToEnd({ animated: true });
          }, 600);
        }}
      >
        <View className={`${COLUMN} gap-6 py-6`}>
          {!chat && !waiting && (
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
          {chat?.messages.map((message, index) =>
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
                onNewChat={onNew}
              />
            ),
          )}
          {waiting && (
            <>
              <Said
                text={waiting.text}
                hasPhoto={!!waiting.photo}
                photo={waiting.photo?.small}
              />
              <Appear key="waiting" delay={400}>
                <Text role="status" className="text-[17px] text-soft">
                  {chat ? "Thinking…" : "Reading your problem…"}
                </Text>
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
      <View
        style={{
          paddingBottom: isKeyboardOpen ? 8 : Math.max(insets.bottom, 12),
        }}
      >
        <View className={`${COLUMN} gap-2 pt-2`}>
          <SayBox
            placeholder={chat ? "Your answer or question" : "Type a problem"}
            disabled={say.isPending || !isReady}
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

/** `nothing` is for as long as there is no tutor for them: the page of an address that doesn't exist. */
export function TutorScreen({ nothing }: { nothing: ReactNode }) {
  const { chat } = useLocalSearchParams<{ chat?: string }>();
  const router = useRouter();
  const wide = useWideScreen();
  const [barHeight, setBarHeight] = useState(0);
  useStatusBar("coral");
  const [isNew, setIsNew] = useState(false);
  // A new number starts the conversation's part of the page afresh.
  const [visit, setVisit] = useState(0);
  // The conversation's part is made anew when the window gets narrow, and must not send it again.
  const carried = useRef<Carried | null>(null);
  const takeCarried = () => {
    const taken = carried.current;
    carried.current = null;
    return taken;
  };
  const { data, error, refetch } = useTutor(chat);
  // Until the server has answered this account, nothing says what this page is.
  const [isKnown, setIsKnown] = useState(false);
  if (data && !isKnown) setIsKnown(true);
  if (error instanceof TournamentRefusal) return nothing;
  if (error && !data)
    return (
      <View className="flex-1 bg-page">
        <Loading failed onRetry={() => void refetch()} />
      </View>
    );
  if (data?.access === "member") return <TutorIntro />;
  if (data?.access === "permission")
    return <AskParent parentEmail={data.parent_email} name={data.name} />;

  const show = (id: string | undefined, first: Carried | null = null) => {
    carried.current = first;
    setIsNew(!id);
    setVisit((count) => count + 1);
    router.setParams({ chat: id });
  };
  const startNew = (first?: Carried) => {
    show(undefined, first);
  };
  const conversation = data ? (
    <Conversation
      key={visit}
      chat={isNew ? null : data.chat}
      isReady={data.is_ready}
      top={wide ? barHeight : 0}
      takeCarried={takeCarried}
      onNew={startNew}
      onSaid={() => {
        setIsNew(false);
      }}
    />
  ) : (
    <View className="flex-1 bg-page" />
  );
  if (!wide || !isKnown) return conversation;
  return (
    <View className="flex-1 bg-page">
      <View
        onLayout={({ nativeEvent: { layout } }) => {
          setBarHeight(layout.height);
        }}
      >
        <SectionBar />
      </View>
      <View className="flex-1 flex-row">
        <ChatList
          shown={isNew ? null : (chat ?? data?.chat?.id ?? null)}
          onNew={() => {
            startNew();
          }}
          onChoose={show}
        />
        {conversation}
      </View>
    </View>
  );
}
