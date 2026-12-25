import { ComponentRef, useEffect, useRef, useState } from "react";
import { StyleSheet, View, ViewProps, ViewStyle } from "react-native";

import type { CSSAnimationProperties } from "react-native-reanimated";

// Browsers can do all of this with plain CSS. Reanimated would add a fifth to
// what everyone downloads before the website starts, so only its types are here.

const isStill =
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const useReducedMotion = () => isStill;

export const cubicBezier = (...points: number[]) =>
  `cubic-bezier(${points.join(", ")})`;

type Keyframes = Record<string, ViewStyle>;

// The style sheet can't be asked to forget one, so each is made only once.
const madeKeyframes = new Map<string, ViewStyle>();
const keyframesStyle = (keyframes: Keyframes) => {
  const key = JSON.stringify(keyframes);
  const made = madeKeyframes.get(key);
  if (made) return made;
  const { style } = StyleSheet.create({
    style: { animationKeyframes: keyframes } as ViewStyle,
  });
  madeKeyframes.set(key, style);
  return style;
};

const inMs = (time: unknown) =>
  typeof time === "number" ? `${time.toString()}ms` : time;

const toKebab = (property: unknown) =>
  typeof property === "string"
    ? property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
    : property;

function AnimatedView({ style, ...props }: ViewProps) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [isOver, setIsOver] = useState(false);
  const {
    animationName,
    animationDuration,
    animationDelay,
    animationTimingFunction,
    animationIterationCount,
    animationDirection,
    animationFillMode,
    transitionProperty,
    transitionDuration,
    transitionTimingFunction,
    ...still
  } = StyleSheet.flatten(style) as ViewStyle &
    Partial<CSSAnimationProperties> &
    Record<string, unknown>;

  // An animation that stays would run again whenever somebody comes back to
  // the page, because the router hides pages with `display: none`.
  const isAnimated = !!animationName && !isOver;
  useEffect(() => {
    if (!isAnimated) return;
    const element = ref.current as unknown as HTMLElement;
    const onEnd = (event: AnimationEvent) => {
      if (event.target === element) setIsOver(true);
    };
    element.addEventListener("animationend", onEnd);
    return () => {
      element.removeEventListener("animationend", onEnd);
    };
  }, [isAnimated]);

  const { from, to } = (animationName ?? {}) as Keyframes;
  return (
    <View
      ref={ref}
      {...props}
      style={[
        still,
        !!transitionProperty &&
          ({
            transitionProperty: toKebab(transitionProperty),
            transitionDuration: inMs(transitionDuration),
            transitionTimingFunction,
          } as ViewStyle),
        isAnimated && [
          // One that runs once ends where the element is anyway.
          keyframesStyle(animationIterationCount ? { from, to } : { from }),
          {
            animationDuration: inMs(animationDuration),
            animationDelay: inMs(animationDelay ?? 0),
            animationTimingFunction,
            animationIterationCount: animationIterationCount ?? 1,
            animationDirection: animationDirection ?? "normal",
            animationFillMode: animationFillMode ?? "none",
          } as ViewStyle,
        ],
      ]}
    />
  );
}

export const Animated = { View: AnimatedView };
