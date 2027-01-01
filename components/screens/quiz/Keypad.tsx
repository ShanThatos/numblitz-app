import { ComponentProps, ReactNode, useRef, useState } from "react";
import { MathProblem } from "~/api/types";
import { Text } from "~/components/ui/Text";
import useHold from "~/hooks/use-hold";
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
  onPress: () => void;
  /** After it was held down for a while. */
  onHold?: () => void;
}

const Key = ({
  label,
  children,
  className,
  textClassName,
  height,
  onPress,
  onHold,
}: KeyProps) => {
  const hold = useHold(onHold);
  // Pressable doesn't notice a second finger, so the app looks at the touches itself.
  const [isDown, setIsDown] = useState(false);
  const press = useInstantPress(() => {
    onPress();
    if (Platform.OS !== "web") {
      setIsDown(true);
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
    }
    hold.start();
  });
  const release = () => {
    setIsDown(false);
    hold.stop();
  };
  return (
    <Pressable
      role="button"
      aria-label={label}
      className={cn(
        "flex-1 items-center justify-center rounded-[15px] bg-tile web:touch-none web:select-none web:transition web:duration-75 web:active:scale-95 web:active:opacity-60",
        className,
        isDown && "scale-95 opacity-60",
      )}
      style={{ height }}
      {...press}
      {...(Platform.OS === "web"
        ? { onPressOut: hold.stop }
        : { onTouchEnd: release, onTouchCancel: release })}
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
  symbol: Symbol,
  on,
  height,
  onPress,
}: {
  /** For screen readers. */
  label: string;
  name: string;
  symbol: string | typeof Delete;
  on?: boolean;
  height: number;
  onPress: () => void;
}) => {
  const color = on ? "#fff" : INK;
  return (
    <Key
      label={label}
      height={height}
      onPress={onPress}
      className={on ? "bg-deep" : "bg-key"}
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
        {height >= 40 && (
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

/** Shorter or slower moves are taps by a thumb that slides. */
const SWIPE_LENGTH = 48;
const SWIPE_TIME = 500;

/**
 * Swiping over the keys moves the cursor to that end. A key acts when it is touched, so a swipe
 * also takes back what its first touch typed.
 */
const useSwipe = (state: InputState, onInput: KeypadProps["onInput"]) => {
  const start = useRef<{ x: number; y: number; time: number } | null>(null);
  const before = useRef<InputState | null>(null);
  const isSwiped = useRef(false);
  const stop = () => {
    start.current = null;
    before.current = null;
  };
  const handlers: ComponentProps<typeof View> = {
    onTouchStart: ({ nativeEvent: { touches } }) => {
      isSwiped.current = false;
      // With two thumbs on the keys, somebody is typing fast.
      start.current =
        touches.length === 1
          ? { x: touches[0].pageX, y: touches[0].pageY, time: Date.now() }
          : null;
    },
    onTouchMove: ({ nativeEvent: { touches } }) => {
      if (!start.current || touches.length !== 1) return;
      const x = touches[0].pageX - start.current.x;
      const y = touches[0].pageY - start.current.y;
      if (Date.now() - start.current.time > SWIPE_TIME) return;
      if (Math.abs(x) < SWIPE_LENGTH || Math.abs(x) < 2 * Math.abs(y)) return;
      isSwiped.current = true;
      onInput({
        type: "swipe",
        to: x < 0 ? "front" : "end",
        before: before.current ?? state,
      });
      stop();
    },
    onTouchEnd: stop,
    onTouchCancel: stop,
  };
  return {
    handlers,
    isSwiped,
    /** For every key but Enter, which can't be taken back. */
    press: (event: InputEvent) => {
      before.current = state;
      onInput(event);
    },
  };
};

interface KeypadProps {
  format: MathProblem["format"];
  state: InputState;
  /** The trick gives the end of the answer first, then the front. */
  twoParts: boolean;
  keyHeight: number;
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
  enterLabel = "Enter",
  onInput,
  onEnter,
}: KeypadProps) {
  const gap = keyHeight >= 50 ? 8 : 6;
  const { handlers, isSwiped, press } = useSwipe(state, onInput);
  const [log, setLog] = useState("");
  const note = (kind: string) => (event: any) => {
    const { identifier, pageX, pageY, timestamp, touches, changedTouches } =
      event.nativeEvent;
    const line = `${kind}${identifier}@${Math.round(pageX)},${Math.round(pageY)} t${Math.round(timestamp) % 100000} n${touches.length} c${changedTouches.length};`;
    setLog((old) => (old + line).slice(-3000));
  };
  const typed = state.boxes[state.box];
  const isAtFront = !!typed && !state.selected && state.cursor === 0;

  const digit = (value: string) => (
    <Key
      key={value}
      label={value}
      height={keyHeight}
      onPress={() => {
        press({ type: "digit", value });
      }}
    />
  );
  const backspace = (
    <Key
      key="backspace"
      label="Backspace"
      height={keyHeight}
      className="bg-key"
      onPress={() => {
        press({ type: "backspace" });
      }}
      onHold={() => {
        if (!isSwiped.current) onInput({ type: "clear" });
      }}
    >
      <Delete
        size={Math.min(28, keyHeight * 0.55)}
        strokeWidth={2.2}
        color={INK}
      />
    </Key>
  );
  const jump = (
    <Helper
      key="jump"
      height={keyHeight}
      on={twoParts && !!typed && state.cursor > 0}
      label={isAtFront ? "Go to the end" : "Go to the front"}
      name={isAtFront ? "end" : "front"}
      symbol={isAtFront ? ArrowRightToLine : ArrowLeftToLine}
      onPress={() => {
        press({ type: isAtFront ? "end" : "front" });
      }}
    />
  );
  const direction = (
    <Helper
      key="direction"
      height={keyHeight}
      on={state.rightToLeft}
      label={
        state.rightToLeft
          ? "Typing from right to left"
          : "Typing from left to right"
      }
      name="typing"
      symbol={state.rightToLeft ? ArrowLeft : ArrowRight}
      onPress={() => {
        press({ type: "turn-around" });
      }}
    />
  );
  const sign = (
    <Helper
      key="sign"
      height={keyHeight}
      label="Plus or minus"
      name="sign"
      symbol="+/−"
      onPress={() => {
        press({ type: "sign" });
      }}
    />
  );
  const point = (
    <Helper
      key="point"
      height={keyHeight}
      label="Decimal point"
      name="point"
      symbol="."
      onPress={() => {
        press({ type: "point" });
      }}
    />
  );
  const nextBox = (
    <Helper
      key="next-box"
      height={keyHeight}
      label="Next box"
      name="next box"
      symbol={ListEnd}
      onPress={() => {
        press({ type: "next-box" });
      }}
    />
  );
  const enter = (
    <Key
      key="enter"
      label={enterLabel}
      height={keyHeight}
      className="bg-deep"
      onPress={onEnter}
    >
      <Text className="text-xl text-[#fff] font-semibold web:select-none">
        {enterLabel}
      </Text>
    </Key>
  );
  // A whole number needs neither, so its 0 is wider and Enter stays in its place.
  const extra = hasPoint(format)
    ? point
    : boxCount(format) > 1
      ? nextBox
      : null;
  const zero = (
    <View key="0" style={extra ? { flex: 1 } : { flexGrow: 2, flexBasis: gap }}>
      <View className="flex-row">{digit("0")}</View>
    </View>
  );
  const rows = [
    [digit("1"), digit("2"), digit("3"), backspace],
    [digit("4"), digit("5"), digit("6"), jump],
    [digit("7"), digit("8"), digit("9"), direction],
    [sign, zero, extra, enter],
  ];

  return (
    <View
      style={{ gap }}
      className="web:touch-none"
      onTouchStart={(e) => {
        note("S")(e);
        handlers.onTouchStart?.(e);
      }}
      onTouchMove={(e) => {
        note("M")(e);
        handlers.onTouchMove?.(e);
      }}
      onTouchEnd={(e) => {
        note("E")(e);
        handlers.onTouchEnd?.(e);
      }}
      onTouchCancel={(e) => {
        note("C")(e);
        handlers.onTouchCancel?.(e);
      }}
    >
      <Text style={{ fontSize: 4, lineHeight: 5, height: 5 }} numberOfLines={1}>
        {`LOG ${log}`}
      </Text>
      {rows.map((row, i) => (
        <View key={i} className="flex-row" style={{ gap }}>
          {row}
        </View>
      ))}
    </View>
  );
}
