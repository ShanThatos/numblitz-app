import { useEffect, useState } from "react";
import { Animated, useReducedMotion } from "~/components/ui/animated";
import { Text } from "~/components/ui/Text";
import { holdOf, MovingPart, MovingPicture, partsAt } from "~/lib/moving";
import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { Pause, Play, RotateCcw } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { MathText } from "./MathText";

const MOVE_MS = 650;

function Part({ part, scale }: { part: MovingPart; scale: number }) {
  const colors = useColors();
  const isStill = useReducedMotion();
  const { at, look, text, size = 18, hidden } = part;
  const [x, y, width, height] = at.map((n) => n * scale);
  const fills = {
    plain: [colors.card, colors.tick, colors.fg],
    pale: [colors.pale, colors.tick, colors.fg],
    coral: [colors.coral, colors.coral, colors.ink],
    deep: [colors.deep, colors.deep, "#fff"],
  };
  const [fill, edge, ink] = look
    ? fills[look]
    : ["transparent", "transparent", colors.fg];
  return (
    <Animated.View
      style={{
        position: "absolute",
        left: x,
        top: y,
        width,
        height,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 12,
        borderWidth: look ? 2 : 0,
        backgroundColor: fill,
        borderColor: edge,
        opacity: hidden ? 0 : 1,
        transform: [{ scale: hidden ? 0.8 : 1 }],
        transitionProperty: [
          "left",
          "top",
          "width",
          "height",
          "opacity",
          "transform",
          "backgroundColor",
          "borderColor",
        ],
        transitionDuration: isStill ? 0 : MOVE_MS,
        transitionTimingFunction: "ease-in-out",
      }}
    >
      {!!text && (
        <MathText size={size * scale} weight={600} color={ink} align="center">
          {text}
        </MathText>
      )}
    </Animated.View>
  );
}

export function MovingPictureView({ picture }: { picture: MovingPicture }) {
  const colors = useColors();
  const [step, setStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [room, setRoom] = useState(0);
  const { about, size, steps } = picture;
  const isOver = step === steps.length - 1;
  const scale = Math.min(1.25, room / size[0]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(
      () => {
        if (isOver) setIsPlaying(false);
        else setStep(step + 1);
      },
      isOver ? 0 : holdOf(steps[step]),
    );
    return () => {
      clearTimeout(timer);
    };
  }, [isOver, isPlaying, step, steps]);

  const Icon = isPlaying ? Pause : isOver ? RotateCcw : Play;
  return (
    <View className="gap-3 rounded-[18px] border border-line bg-card p-3.5">
      <View
        role="img"
        aria-label={about}
        className="items-center"
        onLayout={({ nativeEvent }) => {
          setRoom(nativeEvent.layout.width);
        }}
      >
        <View style={{ width: size[0] * scale, height: size[1] * scale }}>
          {room > 0 &&
            partsAt(picture, step).map(([id, part]) => (
              <Part key={id} part={part} scale={scale} />
            ))}
        </View>
      </View>
      <View className="min-h-[50px] justify-center">
        {steps[step].say.split("\n").map((line) => (
          <MathText key={line} size={17} lineHeight={1.45} align="center">
            {line}
          </MathText>
        ))}
      </View>
      <View className="flex-row items-center justify-between">
        <View className="flex-row">
          {steps.map((_, i) => (
            <Pressable
              key={i}
              role="button"
              aria-label={`Step ${(i + 1).toString()}`}
              className="h-11 w-[18px] items-center justify-center"
              onPress={() => {
                setIsPlaying(false);
                setStep(i);
              }}
            >
              <View
                className={cn(
                  "h-2.5 w-2.5 rounded-full",
                  i <= step ? "bg-tick" : "bg-line",
                )}
              />
            </Pressable>
          ))}
        </View>
        <Pressable
          role="button"
          className="h-11 flex-row items-center gap-2 rounded-xl bg-strong px-4 active:opacity-70"
          onPress={() => {
            if (isOver) setStep(0);
            setIsPlaying(!isPlaying);
          }}
        >
          <Icon size={18} strokeWidth={2.6} color={colors.onstrong} />
          <Text className="text-onstrong font-semibold">
            {isPlaying ? "Pause" : isOver ? "Watch Again" : "Watch"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
