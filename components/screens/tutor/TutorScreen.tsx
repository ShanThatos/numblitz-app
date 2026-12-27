import { ComponentRef, ReactNode, useRef, useState } from "react";
import { messageFor } from "~/api/tournaments";
import { TutorChat, useSay, useTutor } from "~/api/tutor";
import { FORMS } from "~/components/ui/BandPage";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { Appear } from "~/components/ui/motion";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import useStatusBar from "~/hooks/use-status-bar";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ChevronLeft, History } from "lucide-react-native";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Said, TutorSaid } from "./Message";
import { SayBox } from "./SayBox";

import type { ChosenPhoto } from "~/lib/photo";

const COLUMN = "mx-auto w-full max-w-[640px] px-4";

const Conversation = ({
  chat,
  isReady,
  onNew,
  onSaid,
}: {
  /** Null for a new one. */
  chat: TutorChat | null;
  isReady: boolean;
  onNew: () => void;
  onSaid: () => void;
}) => {
  useStatusBar("coral");
  const insets = useSafeAreaInsets();
  const goBack = useGoBack("/");
  const router = useRouter();
  const say = useSay();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const waiting = say.isPending ? say.variables : null;
  // Scrolls only to what is new.
  const newest = [chat?.id, chat?.messages.length, say.status].join();
  const shown = useRef("");

  const send = async (text: string, photo: ChosenPhoto | null) => {
    try {
      await say.mutateAsync({ chat: chat?.id ?? null, text, photo });
      onSaid();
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
            label="Past problems"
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
              New problem
            </Button>
          )}
        </View>
      </View>
      <ScrollView
        ref={scroller}
        className="flex-1"
        {...FORMS}
        onContentSizeChange={() => {
          if (shown.current === newest) return;
          shown.current = newest;
          scroller.current?.scrollToEnd({ animated: true });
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
              <TutorSaid key={index} message={message} />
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
      <View style={{ paddingBottom: Math.max(insets.bottom, 12) }}>
        <View className={`${COLUMN} gap-2 pt-2`}>
          <SayBox
            placeholder={chat ? "Your answer or question" : "Type a problem"}
            disabled={say.isPending || !isReady}
            onSay={send}
          />
          <Text className="text-center text-[13px] leading-[18px] text-soft">
            This is an AI and can be wrong. Leave out students’ names.
          </Text>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

/** `nothing` is for everyone who doesn't have the tutor: the page of an address that doesn't exist. */
export function TutorScreen({ nothing }: { nothing: ReactNode }) {
  const { chat } = useLocalSearchParams<{ chat?: string }>();
  const router = useRouter();
  const [isNew, setIsNew] = useState(false);
  const { data, error } = useTutor(chat);
  if (error) return nothing;
  if (!data) return <View className="flex-1 bg-page" />;
  return (
    <Conversation
      chat={isNew ? null : data.chat}
      isReady={data.is_ready}
      onNew={() => {
        setIsNew(true);
        router.setParams({ chat: undefined });
      }}
      onSaid={() => {
        setIsNew(false);
      }}
    />
  );
}
