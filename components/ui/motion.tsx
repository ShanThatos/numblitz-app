import { ReactNode, useEffect, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewProps,
  ViewStyle,
} from "react-native";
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
  /** False shows it at once, such as what was already there. */
  when?: boolean;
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
  when = true,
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
    <Animated.View style={[style, when && !isStill && animation]}>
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

/** Gets paler and back for as long as something takes. */
export function Pulse({ style, ...props }: ViewProps) {
  const isStill = useReducedMotion();
  const pulse: CSSAnimationProperties = {
    animationName: { from: { opacity: 1 }, to: { opacity: 0.45 } },
    animationDuration: 800,
    animationIterationCount: "infinite",
    animationDirection: "alternate",
    animationTimingFunction: "ease-in-out",
  };
  return <Animated.View {...props} style={[style, !isStill && pulse]} />;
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
  return (
    <Appear from="still" delay={150} style={style}>
      <Pulse accessible role="progressbar" aria-label="Loading" style={style}>
        {children}
      </Pulse>
    </Appear>
  );
}

/** Slides in from the left over the page, and out again, such as a menu. */
export function SidePanel({
  open,
  onClose,
  closeLabel,
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** What a screen reader calls the page beside it, which closes it. */
  closeLabel: string;
  children: ReactNode;
}) {
  const isStill = useReducedMotion();
  // There while it can be seen, and in its place a moment later, so that it moves.
  const [isThere, setIsThere] = useState(open);
  const [isIn, setIsIn] = useState(false);
  if (open && !isThere) setIsThere(true);
  if (!open && isIn) setIsIn(false);

  useEffect(() => {
    if (!isThere) return;
    const timer = setTimeout(
      () => {
        if (open) setIsIn(true);
        else setIsThere(false);
      },
      open ? 20 : isStill ? 0 : TURN_MS,
    );
    return () => {
      clearTimeout(timer);
    };
  }, [isStill, isThere, open]);

  const moves = {
    transitionDuration: isStill ? 0 : TURN_MS,
    transitionTimingFunction: EASE_OUT,
  };
  return (
    <Modal transparent visible={isThere} onRequestClose={onClose}>
      <View className="flex-1">
        <Animated.View
          style={{
            ...StyleSheet.absoluteFill,
            opacity: isIn ? 1 : 0,
            transitionProperty: "opacity",
            ...moves,
          }}
        >
          <Pressable
            aria-label={closeLabel}
            className="flex-1 bg-[rgba(18,16,20,0.45)] web:cursor-auto"
            onPress={onClose}
          />
        </Animated.View>
        <Animated.View
          style={{
            width: "82%",
            maxWidth: 340,
            height: "100%",
            transform: [{ translateX: isIn ? 0 : -340 }],
            transitionProperty: "transform",
            ...moves,
          }}
        >
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

/**
 * Fades a page of the website in, also when somebody comes back to it. The app
 * has the iPhone's own transitions. `when` is false for a page that fades only
 * the part below the coral bar, so that the bar doesn't blink.
 */
export function PageFade({
  children,
  when = true,
}: {
  children: ReactNode;
  when?: boolean;
}) {
  if (Platform.OS !== "web") return children;
  return (
    <View className={when ? "page-fade flex-1" : "flex-1"}>{children}</View>
  );
}
