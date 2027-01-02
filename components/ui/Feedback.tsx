import { useState } from "react";
import { useContact } from "~/api/contact";
import { MOST_LETTERS, useSendFeedback } from "~/api/feedback";
import useWideScreen from "~/hooks/use-wide-screen";
import { Link, usePathname } from "expo-router";
import { X } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { Button } from "./Button";
import { IconButton } from "./IconButton";
import { Popup } from "./motion";
import { Text } from "./Text";
import { TextBox } from "./TextBox";

export function Feedback({ className }: { className: string }) {
  const wide = useWideScreen();
  const page = usePathname();
  const { data: contact } = useContact();
  const { mutate, isPending, isSuccess, isError, reset } = useSendFeedback();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const message = text.trim();
  const close = () => {
    setOpen(false);
  };

  return (
    <>
      <Pressable
        role="button"
        className="py-1"
        onPress={() => {
          if (!isPending) reset();
          setOpen(true);
        }}
      >
        <Text className={className}>Feedback</Text>
      </Pressable>
      <Popup open={open} onClose={close} closeLabel="Close feedback">
        <ScrollView
          className="grow-0 rounded-[22px] border border-line bg-page"
          contentContainerClassName="gap-4 p-5 pt-3"
          keyboardShouldPersistTaps="handled"
        >
          <View className="flex-row items-center">
            <Text
              role="heading"
              aria-level={2}
              className="flex-1 font-bold text-xl"
            >
              Send Feedback
            </Text>
            <IconButton
              icon={X}
              label="Close"
              className="-mr-2"
              onPress={close}
            />
          </View>
          {isSuccess ? (
            <>
              <Text role="status">Thank you! We read all feedback.</Text>
              <Button small onPress={close}>
                Done
              </Button>
            </>
          ) : (
            <>
              <View className="gap-2">
                <View className="rounded-2xl border border-line bg-card focus-within:border-tick">
                  <TextBox
                    multiline
                    autoFocus={wide}
                    aria-label="Your feedback"
                    placeholder="What’s wrong, or what could be better?"
                    maxLength={MOST_LETTERS}
                    value={text}
                    onChangeText={setText}
                    className="h-[122px] px-3.5 py-3 align-top font-normal text-[17px] leading-[24px] text-fg placeholder:text-soft web:outline-none"
                  />
                </View>
                <Text className="text-[13px] leading-[18px] text-soft">
                  Please leave out names, emails and phone numbers.
                </Text>
              </View>
              {isError && (
                <Text role="alert" className="text-[15px]">
                  This didn’t send. Please try again.
                </Text>
              )}
              <Button
                small
                loading={isPending}
                disabled={!message || isPending}
                onPress={() => {
                  mutate(
                    { message, page },
                    {
                      onSuccess: () => {
                        setText("");
                      },
                    },
                  );
                }}
              >
                Send
              </Button>
              {contact && (
                <Text className="text-center text-[13px] leading-[18px] text-soft">
                  Need an answer? Email{" "}
                  <Link href={`mailto:${contact.email}`} className="underline">
                    {contact.email}
                  </Link>
                </Text>
              )}
            </>
          )}
        </ScrollView>
      </Popup>
    </>
  );
}
