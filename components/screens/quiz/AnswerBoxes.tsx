import { useEffect, useState } from "react";
import { fontFamily } from "~/components/ui/Text";
import { InputState } from "~/lib/quiz/input";
import { useColors } from "~/lib/theme";
import { Pressable, Text, View } from "react-native";

const Cursor = ({ height, color }: { height: number; color: string }) => {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const interval = setInterval(() => {
      setVisible((visible) => !visible);
    }, 500);
    return () => {
      clearInterval(interval);
    };
  }, []);
  return (
    <View
      style={{
        width: 3,
        marginHorizontal: 1,
        height,
        borderRadius: 2,
        backgroundColor: color,
        opacity: visible ? 1 : 0,
      }}
    />
  );
};

interface BoxProps {
  text: string;
  negative?: boolean;
  active: boolean;
  onPaper?: boolean;
  cursor: number;
  selected: boolean;
  width: number;
  size: number;
  centered?: boolean;
  label: string;
  onPress: () => void;
}

const Box = ({
  text,
  negative,
  active,
  onPaper,
  cursor,
  selected,
  width,
  size,
  centered,
  label,
  onPress,
}: BoxProps) => {
  const colors = useColors();
  const ink = onPaper ? colors.fg : colors.ink;
  const filled = onPaper ? colors.card : colors.tile;
  // Long answers shrink as they are typed, so the box gives no hint before that.
  const length = text.length + (negative ? 1 : 0);
  const fontSize = Math.min(size, (width - size * 0.8) / (length * 0.66 + 0.2));
  const piece = (part: string, highlighted = false) =>
    !!part && (
      <Text
        numberOfLines={1}
        style={{
          color: highlighted ? filled : ink,
          backgroundColor: highlighted ? ink : undefined,
          fontFamily: fontFamily(700),
          fontSize,
          lineHeight: fontSize * 1.25,
        }}
      >
        {part}
      </Text>
    );

  return (
    <Pressable
      testID="answer-box"
      aria-label={`${label}: ${negative ? "minus " : ""}${text || "empty"}`}
      onPress={onPress}
      className="web:cursor-text"
      style={{
        width,
        height: size * 1.55,
        paddingHorizontal: size * 0.3,
        borderRadius: size * 0.4,
        borderWidth: onPaper ? 2 : 3,
        borderColor: active ? ink : "transparent",
        backgroundColor: active ? filled : onPaper ? colors.blank : colors.key,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: centered ? "center" : "flex-end",
      }}
    >
      {negative && piece("−")}
      {active && selected ? (
        piece(text, true)
      ) : (
        <>
          {piece(text.slice(0, cursor))}
          {active && (
            // A new key restarts the blink, so it stays visible while typing.
            <Cursor
              key={`${cursor.toString()}-${text}`}
              height={fontSize * 0.95}
              color={ink}
            />
          )}
          {piece(text.slice(cursor))}
        </>
      )}
    </Pressable>
  );
};

interface AnswerBoxesProps {
  state: InputState;
  /** 1 on a normal phone. */
  scale: number;
  /** Whether what is typed goes here. On a test there are more questions below each other. */
  active?: boolean;
  /** On the paper of a test, which is dark in dark mode, not on coral. */
  onPaper?: boolean;
  onPressBox: (box: number) => void;
}

export function AnswerBoxes({
  state,
  scale,
  active = true,
  onPaper,
  onPressBox,
}: AnswerBoxesProps) {
  const colors = useColors();
  const { boxes } = state;
  const box = (
    index: number,
    label: string,
    width: number,
    size: number,
    centered = true,
  ) => (
    <Box
      text={boxes[index]}
      negative={index === 0 && state.negative}
      active={active && index === state.box}
      onPaper={onPaper}
      cursor={index === state.box ? state.cursor : 0}
      selected={state.selected}
      width={width * scale}
      size={size * scale}
      centered={centered}
      label={label}
      onPress={() => {
        onPressBox(index);
      }}
    />
  );

  if (boxes.length === 1) return box(0, "Answer", 270, 44, false);

  const top = boxes.length - 2;
  return (
    <View className="flex-row items-center" style={{ gap: 12 * scale }}>
      {boxes.length === 3 && box(0, "Whole number", 112, 44)}
      <View className="items-center" style={{ gap: 7 * scale }}>
        {box(top, "Top", 104, 36)}
        <View
          style={{
            width: 118 * scale,
            height: 4 * scale,
            borderRadius: 2,
            backgroundColor: onPaper ? colors.fg : colors.ink,
          }}
        />
        {box(top + 1, "Bottom", 104, 36)}
      </View>
    </View>
  );
}
