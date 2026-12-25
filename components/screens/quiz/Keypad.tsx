import { ReactNode } from "react";
import { MathProblem } from "~/api/types";
import { Text } from "~/components/ui/Text";
import useInstantPress from "~/hooks/use-instant-press";
import { boxCount, hasPoint, InputEvent, InputState } from "~/lib/quiz/input";
import { cn } from "~/lib/utils";
import * as Haptics from "expo-haptics";
import {
  ArrowLeft,
  ArrowLeftToLine,
  ArrowRight,
  ArrowRightToLine,
  Delete,
  ListEnd,
} from "lucide-react-native";
import { Platform, Pressable, View } from "react-native";

const INK = "#121014";

interface KeyProps {
  label: string;
  /** Without children, the label is what the key shows. */
  children?: ReactNode;
  className?: string;
  textClassName?: string;
  height: number;
  on?: boolean;
  onPress: () => void;
}

const Key = ({
  label,
  children,
  className,
  textClassName,
  height,
  onPress,
}: KeyProps) => {
  const press = useInstantPress(() => {
    if (Platform.OS !== "web") {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
    }
    onPress();
  });
  return (
    <Pressable
      role="button"
      aria-label={label}
      className={cn(
        "flex-1 items-center justify-center rounded-[15px] bg-[#fff] active:scale-95 active:opacity-60 web:touch-manipulation web:select-none web:transition web:duration-75",
        className,
      )}
      style={{ height }}
      {...press}
    >
      {children ?? (
        <Text
          className={cn(
            "text-ink font-semibold web:select-none",
            textClassName,
          )}
          style={{
            fontSize: Math.min(26, height * 0.5),
            lineHeight: height * 0.62,
          }}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
};

const SYMBOL_SIZE = 20;

const Helper = ({
  label,
  name,
  symbol,
  on,
  wide,
  height,
  onPress,
}: {
  /** For screen readers. */
  label: string;
  name: string;
  symbol: string | typeof Delete;
  on?: boolean;
  wide?: boolean;
  height: number;
  onPress: () => void;
}) => {
  const color = on ? "#fff" : INK;
  const Symbol = symbol;
  return (
    <Key
      label={label}
      height={height}
      onPress={onPress}
      className={cn(
        "rounded-[14px]",
        on ? "bg-ink" : "bg-[#FBDDD6]",
        wide && "flex-[1.6]",
      )}
    >
      <View className="items-center">
        {typeof Symbol === "string" ? (
          <Text
            className="font-semibold web:select-none"
            style={{ color, fontSize: 18, lineHeight: SYMBOL_SIZE }}
          >
            {Symbol}
          </Text>
        ) : (
          <Symbol size={SYMBOL_SIZE} strokeWidth={2.4} color={color} />
        )}
        {height >= 44 && (
          <Text
            numberOfLines={1}
            className="text-xs leading-4 font-semibold web:select-none"
            style={{ color }}
          >
            {name}
          </Text>
        )}
      </View>
    </Key>
  );
};

interface KeypadProps {
  format: MathProblem["format"];
  state: InputState;
  /** The trick gives the end of the answer first, then the front. */
  twoParts: boolean;
  keyHeight: number;
  /** Four keys in a row, for a phone on its side. */
  flat?: boolean;
  /** What the big key says. */
  enterLabel?: string;
  onInput: (event: InputEvent) => void;
  onEnter: () => void;
}

export function Keypad({
  format,
  state,
  twoParts,
  keyHeight,
  flat,
  enterLabel = "Enter",
  onInput,
  onEnter,
}: KeypadProps) {
  const gap = keyHeight >= 50 ? 8 : 6;
  const helper = { height: Math.max(32, keyHeight - 6) };
  const boxes = boxCount(format);
  const typed = state.boxes[state.box];

  const digit = (value: number) => (
    <Key
      key={value}
      label={value.toString()}
      height={keyHeight}
      onPress={() => {
        onInput({ type: "digit", value: value.toString() });
      }}
    />
  );
  const backspace = (
    <Key
      key="backspace"
      label="Delete"
      height={keyHeight}
      className="bg-[#F6CFC6]"
      onPress={() => {
        onInput({ type: "backspace" });
      }}
    >
      <Delete
        size={Math.min(28, keyHeight * 0.55)}
        strokeWidth={2.2}
        color={INK}
      />
    </Key>
  );
  const enter = (
    <Key
      key="enter"
      label={enterLabel}
      height={keyHeight}
      className="bg-ink"
      onPress={onEnter}
    >
      <Text className="text-xl text-[#fff] font-semibold web:select-none">
        {enterLabel}
      </Text>
    </Key>
  );
  const rows = flat
    ? [
        [digit(1), digit(2), digit(3), backspace],
        [digit(4), digit(5), digit(6), digit(0)],
        [digit(7), digit(8), digit(9), enter],
      ]
    : [
        [digit(1), digit(2), digit(3)],
        [digit(4), digit(5), digit(6)],
        [digit(7), digit(8), digit(9)],
        [backspace, digit(0), enter],
      ];

  return (
    <View style={{ gap }}>
      <View className="flex-row" style={{ gap: 6 }}>
        <Helper
          {...helper}
          label="Plus or minus"
          name="sign"
          symbol="+/−"
          onPress={() => {
            onInput({ type: "sign" });
          }}
        />
        {hasPoint(format) && (
          <Helper
            {...helper}
            label="Decimal point"
            name="point"
            symbol="."
            onPress={() => {
              onInput({ type: "point" });
            }}
          />
        )}
        {boxes > 1 && (
          <Helper
            {...helper}
            on
            wide
            label="Next box"
            name="next box"
            symbol={ListEnd}
            onPress={() => {
              onInput({ type: "next-box" });
            }}
          />
        )}
        <Helper
          {...helper}
          on={twoParts && !!typed && state.cursor > 0}
          label="Go to the front"
          name="front"
          symbol={ArrowLeftToLine}
          onPress={() => {
            onInput({ type: "front" });
          }}
        />
        <Helper
          {...helper}
          label="Go to the end"
          name="end"
          symbol={ArrowRightToLine}
          onPress={() => {
            onInput({ type: "end" });
          }}
        />
        {boxes === 1 && (
          <Helper
            {...helper}
            on={state.rightToLeft}
            label={
              state.rightToLeft
                ? "Typing from right to left"
                : "Typing from left to right"
            }
            name="typing"
            symbol={state.rightToLeft ? ArrowLeft : ArrowRight}
            onPress={() => {
              onInput({ type: "turn-around" });
            }}
          />
        )}
        <Helper
          {...helper}
          label="Clear"
          name="clear"
          symbol="C"
          onPress={() => {
            onInput({ type: "clear" });
          }}
        />
      </View>
      {rows.map((row, i) => (
        <View key={i} className="flex-row" style={{ gap }}>
          {row}
        </View>
      ))}
    </View>
  );
}
