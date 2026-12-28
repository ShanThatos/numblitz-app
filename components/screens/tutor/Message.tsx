import { useEffect, useState } from "react";
import { largePhoto, useTutorPhoto } from "~/api/tutor";
import { FigureView } from "~/components/math/FigureView";
import { MathText } from "~/components/math/MathText";
import { Button } from "~/components/ui/Button";
import { Appear, Placeholder } from "~/components/ui/motion";
import { Text } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { trickPath } from "~/lib/trickPage";
import { Link } from "expo-router";
import { ChevronRight, Image as PhotoIcon } from "lucide-react-native";
import { Image, Pressable, View } from "react-native";
import { withBoxes } from "./blanks";
import { Equations } from "./Equations";
import { Sketch } from "./Sketch";

import type { TutorMessage } from "~/api/tutor";
import type { ChosenPhoto, Photo } from "~/lib/photo";

const isEquation = (line: string) => /^\$[^$]+\$$/.test(line);

/** Each line is drawn by itself, because a formula in a text makes one line of it. */
const Lines = ({ children }: { children: string }) => {
  const lines = withBoxes(children)
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  /** Equations that follow each other stand together. */
  const blocks = lines.reduce<string[][]>((all, line) => {
    const last = all.at(-1);
    if (last && isEquation(line) && isEquation(last[0])) last.push(line);
    else all.push([line]);
    return all;
  }, []);
  return blocks.map((block, i) =>
    isEquation(block[0]) ? (
      <Equations key={i} lines={block} />
    ) : (
      <MathText key={i} size={18}>
        {block[0]}
      </MathText>
    ),
  );
};

const PhotoPlaceholder = () => (
  <View className="w-full max-w-[420px] self-end">
    <Placeholder>
      <View className="rounded-[18px] bg-pale" style={{ aspectRatio: 4 / 3 }} />
    </Placeholder>
  </View>
);

/** Of photos seen before, by their data, so that one keeps its place when it is shown again. */
const shapes = new Map<string, number>();

/** As wide as the column on a phone, because small print must stay readable. */
const SentPhoto = ({ photo: { type, data } }: { photo: Photo }) => {
  const uri = `data:${type};base64,${data}`;
  const [shape, setShape] = useState(shapes.get(data));
  useEffect(() => {
    Image.getSize(uri, (width, height) => {
      shapes.set(data, width / height);
      setShape(width / height);
    });
  }, [data, uri]);
  if (!shape) return <PhotoPlaceholder />;
  return (
    <Image
      source={{ uri }}
      aria-label="Your photo"
      resizeMode="contain"
      className="w-full max-w-[420px] self-end rounded-[18px]"
      style={{ aspectRatio: shape }}
    />
  );
};

/** The words as typed: a lone $ or * is only that. */
export const Said = ({
  text,
  hasPhoto,
  photoId,
  photo,
}: {
  text: string;
  hasPhoto?: boolean;
  photoId?: string;
  photo?: Photo;
}) => {
  const colors = useColors();
  const { data, isLoading } = useTutorPhoto(photo ? undefined : photoId);
  const shown = photo ?? data;
  const isMissing = hasPhoto && !shown && !isLoading;
  const isBubble = !!text || isMissing;
  return (
    <View className="gap-2">
      {shown && <SentPhoto photo={shown} />}
      {!shown && isLoading && <PhotoPlaceholder />}
      {isBubble && (
        <View className="ml-10 gap-2 self-end rounded-[18px] rounded-br-md bg-pale px-4 py-3">
          {isMissing && (
            <View className="flex-row items-center gap-2">
              <PhotoIcon size={18} color={colors.soft} />
              <Text className="text-soft">Photo</Text>
            </View>
          )}
          {!!text && <Text className="text-[17px] leading-6">{text}</Text>}
        </View>
      )}
    </View>
  );
};

/** What a new conversation starts with. */
export interface Carried {
  text: string;
  photo: ChosenPhoto | null;
}

/** Sends something that was typed before, with its photo. */
export const CarryButton = ({
  asked: { text, photo: id },
  photo: sent,
  children,
  onPress,
}: {
  asked: NonNullable<TutorMessage["new_chat"]>;
  /** As large as it was, if it was just chosen. */
  photo: ChosenPhoto | null;
  children: string;
  onPress: (carried: Carried) => void;
}) => {
  const photo = sent ?? largePhoto(id);
  const { data, isLoading } = useTutorPhoto(photo ? undefined : id);
  return (
    <Button
      small
      className="self-start"
      loading={isLoading}
      onPress={() => {
        // After a while only the small copy is left.
        onPress({
          text,
          photo: photo ?? (data ? { ...data, small: data } : null),
        });
      }}
    >
      {children}
    </Button>
  );
};

export function TutorSaid({
  message: { text, figure, drawing, page, new_chat: asked },
  photo = null,
  isNew = false,
  onNewChat,
}: {
  message: TutorMessage;
  /** The one that was just sent, as large as it was. */
  photo?: ChosenPhoto | null;
  /** Whether it just came. */
  isNew?: boolean;
  onNewChat: (carried: Carried) => void;
}) {
  const colors = useColors();
  return (
    <Appear when={isNew}>
      <View className="mr-4 gap-3">
        <Lines>{text}</Lines>
        {figure && (
          <View className="items-center rounded-[18px] border border-line bg-card p-4">
            <FigureView figure={figure} paper="card" centered />
          </View>
        )}
        {drawing && <Sketch drawing={drawing} />}
        {page && (
          <Link href={trickPath(page)} asChild>
            <Pressable
              role="link"
              className="min-h-12 flex-row items-center justify-between gap-3 rounded-2xl border border-line bg-card px-4 py-2 active:opacity-70"
            >
              <Text className="shrink font-semibold">{page.title}</Text>
              <ChevronRight size={20} color={colors.fg} />
            </Pressable>
          </Link>
        )}
        {asked && (
          <CarryButton asked={asked} photo={photo} onPress={onNewChat}>
            Start a new chat
          </CarryButton>
        )}
      </View>
    </Appear>
  );
}
