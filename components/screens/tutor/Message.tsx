import { useState } from "react";
import { FigureView } from "~/components/math/FigureView";
import { MathText } from "~/components/math/MathText";
import { Button } from "~/components/ui/Button";
import { Appear } from "~/components/ui/motion";
import { fontFamily, Text } from "~/components/ui/Text";
import { TextBox } from "~/components/ui/TextBox";
import { useColors } from "~/lib/theme";
import { trickPath } from "~/lib/trickPage";
import { Link } from "expo-router";
import { ChevronRight, Image } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { Equations } from "./Equations";
import { Sketch } from "./Sketch";

import type { TutorMessage } from "~/api/tutor";

const isEquation = (line: string) => /^\$[^$]+\$$/.test(line);

/** Each line is drawn by itself, because a formula in a text makes one line of it. */
const Lines = ({ children }: { children: string }) => {
  const lines = children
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

/** The words as typed: a lone $ or * is only that. */
export const Said = ({
  text,
  hasPhoto,
}: {
  text: string;
  hasPhoto?: boolean;
}) => {
  const colors = useColors();
  return (
    <View className="ml-10 gap-2 self-end rounded-[18px] rounded-br-md bg-pale px-4 py-3">
      {hasPhoto && (
        <View className="flex-row items-center gap-2">
          <Image size={18} color={colors.soft} />
          <Text className="text-soft">Photo</Text>
        </View>
      )}
      {!!text && <Text className="text-[17px] leading-6">{text}</Text>}
    </View>
  );
};

/** For the owner, whose notes shape how the tutor teaches. */
const Note = ({
  note = "",
  onSave,
}: {
  note?: string;
  onSave: (note: string) => Promise<unknown>;
}) => {
  const colors = useColors();
  const [text, setText] = useState<string | null>(null);
  const [state, setState] = useState<"saving" | "failed" | null>(null);
  if (text === null) {
    return (
      <Pressable
        role="button"
        className="min-h-8 justify-center self-start active:opacity-60"
        onPress={() => {
          setText(note);
        }}
      >
        <Text className="text-[15px] leading-5 text-soft underline">
          {note ? `Your note: ${note}` : "I’d say something else"}
        </Text>
      </Pressable>
    );
  }
  return (
    <View className="gap-2">
      <TextBox
        autoFocus
        multiline
        aria-label="What would you say?"
        placeholder="What would you say?"
        placeholderTextColor={colors.soft}
        className="min-h-[72px] rounded-2xl border border-line bg-card p-3 focus:border-tick web:outline-none"
        style={{
          color: colors.fg,
          fontFamily: fontFamily(400),
          fontSize: 16,
        }}
        value={text}
        onChangeText={setText}
      />
      {state === "failed" && (
        <Text role="alert">The note wasn’t saved. Try again.</Text>
      )}
      <View className="flex-row gap-2">
        <Button
          small
          loading={state === "saving"}
          onPress={() => {
            setState("saving");
            onSave(text).then(
              () => {
                setState(null);
                setText(null);
              },
              () => {
                setState("failed");
              },
            );
          }}
        >
          Save note
        </Button>
        <Button
          small
          look="outline"
          onPress={() => {
            setText(null);
          }}
        >
          Cancel
        </Button>
      </View>
    </View>
  );
};

export function TutorSaid({
  message: { text, figure, drawing, page, note },
  onNote,
}: {
  message: TutorMessage;
  onNote: (note: string) => Promise<unknown>;
}) {
  const colors = useColors();
  return (
    <Appear>
      <View className="mr-4 gap-3">
        <Lines>{text}</Lines>
        {figure && (
          <View className="items-center rounded-[18px] border border-line bg-card p-4">
            <FigureView figure={figure} paper="card" />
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
        <Note note={note} onSave={onNote} />
      </View>
    </Appear>
  );
}
