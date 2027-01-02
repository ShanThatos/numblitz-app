import { useEffect, useState } from "react";
import { IconButton } from "~/components/ui/IconButton";
import { Text } from "~/components/ui/Text";
import { TextBox } from "~/components/ui/TextBox";
import { useBusy } from "~/lib/busy";
import { choosePhoto, Photo } from "~/lib/photo";
import { cn } from "~/lib/utils";
import { ArrowUp, ImagePlus, X } from "lucide-react-native";
import { Image, Platform, View } from "react-native";
import { PasteBox } from "./PasteBox";

import type { Carried } from "./Message";

const MOST_HEIGHT = 160;

/** Where the student types, with a photo if they like. */
export function SayBox({
  placeholder,
  disabled,
  takeCarried,
  onSay,
}: {
  placeholder: string;
  disabled: boolean;
  /** Gives, only once, what to send right away. */
  takeCarried: () => Carried | null;
  /** Gives whether it worked. Otherwise the words stay in the box. */
  onSay: (text: string, photo: Photo | null) => Promise<boolean>;
}) {
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<Photo | null>(null);
  useBusy(!!photo);
  const [isBroken, setIsBroken] = useState(false);
  const [height, setHeight] = useState(0);

  const take = (chosen: Promise<Photo | null>) => {
    setIsBroken(false);
    chosen.then(
      (photo) => {
        if (photo) setPhoto(photo);
      },
      () => {
        setIsBroken(true);
      },
    );
  };

  const canSend = !disabled && (!!text.trim() || !!photo);
  const putBack = (sent: Carried) => {
    setText((typed) => typed || sent.text);
    setPhoto((chosen) => chosen ?? sent.photo);
  };
  const send = async () => {
    if (!canSend) return;
    // The page shows them at once, so the box is free again.
    setText("");
    setPhoto(null);
    setHeight(0);
    if (!(await onSay(text.trim(), photo))) putBack({ text, photo });
  };
  useEffect(() => {
    const carried = takeCarried();
    if (!carried) return;
    void onSay(carried.text, carried.photo).then((isSent) => {
      if (!isSent) putBack(carried);
    });
  });

  return (
    <PasteBox onPhoto={take}>
      <View className="gap-2">
        {isBroken && (
          <Text role="alert" className="text-[15px]">
            This photo can’t be opened. Try a screenshot of it.
          </Text>
        )}
        {photo && (
          <View className="flex-row items-start">
            <Image
              source={{ uri: `data:${photo.type};base64,${photo.data}` }}
              aria-label="Your photo"
              resizeMode="cover"
              className="size-20 rounded-xl border border-line"
            />
            <IconButton
              icon={X}
              label="Remove the photo"
              onPress={() => {
                setPhoto(null);
              }}
            />
          </View>
        )}
        <View className="flex-row items-end gap-1 rounded-[22px] border border-line bg-card p-1 focus-inside:border-tick">
          <IconButton
            icon={ImagePlus}
            label="Add a photo"
            onPress={() => {
              take(choosePhoto());
            }}
          />
          <TextBox
            multiline
            aria-label="Your message"
            placeholder={placeholder}
            className="flex-1 py-[10px] font-normal text-[17px] leading-[24px] text-fg placeholder:text-soft web:outline-none"
            style={{ height: Math.min(MOST_HEIGHT, Math.max(44, height)) }}
            value={text}
            onChangeText={(next) => {
              // It grows with the text, and shrinks only once it is empty.
              if (!next) setHeight(0);
              setText(next);
            }}
            onContentSizeChange={({ nativeEvent: { contentSize } }) => {
              setHeight(contentSize.height);
            }}
            onKeyPress={(event) => {
              const { key, shiftKey, isComposing } =
                event.nativeEvent as unknown as KeyboardEvent;
              if (Platform.OS !== "web" || key !== "Enter") return;
              if (shiftKey || isComposing) return;
              event.preventDefault();
              void send();
            }}
          />
          <IconButton
            icon={ArrowUp}
            label="Send"
            iconClassName="text-onstrong"
            disabled={!canSend}
            className={cn("rounded-[18px] bg-strong", !canSend && "opacity-40")}
            onPress={() => void send()}
          />
        </View>
      </View>
    </PasteBox>
  );
}
