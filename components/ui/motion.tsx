import { ReactNode, useEffect, useState } from "react";
import { Platform, StyleProp, View, ViewStyle } from "react-native";
import { Animated, cubicBezier, useReducedMotion } from "./animated";

import type { CSSAnimationProperties } from "react-native-reanimated";

// All movement in the app is made here, so that it feels the same everywhere
// and stops for people who turned on "Reduce Motion" on their device. The app
// moves things with Reanimated and the website with CSS, see `animated.web.tsx`.

/** Fast at first, so that nobody waits for it. */
const EASE_OUT = cubicBezier(0.2, 0.8, 0.2, 1);
const TURN_MS = 220;

const STARTS = {
  below: [{ translateX: 0 }, { translateY: 10 }, { scale: 1 }],
  right: [{ translateX: 16 }, { translateY: 0 }, { scale: 1 }],
  small: [{ translateX: 0 }, { translateY: 0 }, { scale: 0.94 }],
  still: undefined,
};
const AT_REST = [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }];

interface AppearProps {
  children: ReactNode;
  /** Where it comes from. "still" only fades in. */
  from?: keyof typeof STARTS;
  /** In milliseconds. */
  delay?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}

/** Fades in once, when it is first shown. A new `key` shows it again. */
export function Appear({
  children,
  from = "below",
  delay = 0,
  duration = 260,
  style,
}: AppearProps) {
  const isStill = useReducedMotion();
  const start = STARTS[from];
  const animation: CSSAnimationProperties = {
    animationName: {
      from: { opacity: 0, ...(start && { transform: start }) },
      to: { opacity: 1, ...(start && { transform: AT_REST }) },
    },
    animationDuration: duration,
    animationDelay: delay,
    animationTimingFunction: EASE_OUT,
    // Hidden until its delay is over, and free of the animation afterwards.
    animationFillMode: "backwards",
  };
  return (
    <Animated.View style={[style, !isStill && animation]}>
      {children}
    </Animated.View>
  );
}

/** Grows to its width or height once, such as a bar of a chart. */
export function Grow({
  side,
  size,
  delay = 0,
  style,
  children,
}: {
  side: "width" | "height";
  size: number | `${number}%`;
  delay?: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const isStill = useReducedMotion();
  const none = typeof size === "number" ? 0 : ("0%" as const);
  const animation: CSSAnimationProperties = {
    animationName: { from: { [side]: none }, to: { [side]: size } },
    animationDuration: 600,
    animationDelay: delay,
    animationTimingFunction: EASE_OUT,
    animationFillMode: "backwards",
  };
  return (
    <Animated.View style={[style, { [side]: size }, !isStill && animation]}>
      {children}
    </Animated.View>
  );
}

/** Changes its color smoothly. */
export function Tint({
  color,
  style,
}: {
  color: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Animated.View
      style={[
        style,
        {
          backgroundColor: color,
          transitionProperty: "backgroundColor",
          transitionDuration: 250,
        },
      ]}
    />
  );
}

/** Turns an arrow around while something is open. */
export function Turn({ on, children }: { on: boolean; children: ReactNode }) {
  const isStill = useReducedMotion();
  return (
    <Animated.View
      style={{
        transform: [{ rotate: on ? "180deg" : "0deg" }],
        transitionProperty: "transform",
        transitionDuration: isStill ? 0 : TURN_MS,
        transitionTimingFunction: EASE_OUT,
      }}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Slides open and shut. What is inside exists only while it can be seen, so it
 * starts over each time it opens.
 */
export function Drawer({
  open,
  children,
}: {
  open: boolean;
  children: ReactNode;
}) {
  const isStill = useReducedMotion();
  const [wasOpen, setWasOpen] = useState(open);
  const [isShown, setIsShown] = useState(open);
  // What is open from the start doesn't slide.
  const [slides, setSlides] = useState(false);
  const [height, setHeight] = useState<number>();
  if (open !== wasOpen) {
    setWasOpen(open);
    setSlides(!isStill);
    if (open) setIsShown(true);
  }

  useEffect(() => {
    if (open || !isShown) return;
    const timer = setTimeout(
      () => {
        setIsShown(false);
        setHeight(undefined);
      },
      isStill ? 0 : TURN_MS,
    );
    return () => {
      clearTimeout(timer);
    };
  }, [isShown, isStill, open]);

  const shownHeight = open ? (height ?? (slides ? 0 : "auto")) : 0;
  return (
    <Animated.View
      aria-hidden={!open}
      style={[
        { overflow: "hidden", height: shownHeight },
        slides && {
          transitionProperty: "height",
          transitionDuration: TURN_MS,
          transitionTimingFunction: EASE_OUT,
        },
      ]}
    >
      {isShown && (
        <View
          // On iOS nothing in a drawer of no height has a height itself, unless
          // it is absolute. So this can always tell how far to open.
          className={
            shownHeight === "auto" ? undefined : "absolute left-0 right-0 top-0"
          }
          onLayout={({ nativeEvent: { layout } }) => {
            // A page of the website that isn't on top is hidden, which makes it 0.
            if (layout.height) setHeight(layout.height);
          }}
        >
          {children}
        </View>
      )}
    </Animated.View>
  );
}

/**
 * Stands in for something that is loading, in its shape. It waits a moment, so
 * that nothing flashes when the answer is quick.
 */
export function Placeholder({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const isStill = useReducedMotion();
  const pulse: CSSAnimationProperties = {
    animationName: { from: { opacity: 1 }, to: { opacity: 0.45 } },
    animationDuration: 800,
    animationIterationCount: "infinite",
    animationDirection: "alternate",
    animationTimingFunction: "ease-in-out",
  };
  return (
    <Appear from="still" delay={150} style={style}>
      <Animated.View
        accessible
        role="progressbar"
        aria-label="Loading"
        style={[style, !isStill && pulse]}
      >
        {children}
      </Animated.View>
    </Appear>
  );
}

/**
 * Fades a page of the website in, also when somebody comes back to it. The app
 * has the iPhone's own transitions.
 */
export function PageFade({ children }: { children: ReactNode }) {
  if (Platform.OS !== "web") return children;
  return <View className="page-fade flex-1">{children}</View>;
}
