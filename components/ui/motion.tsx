import { ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import useWideScreen from "~/hooks/use-wide-screen";
import { cn } from "~/lib/utils";
import {
  Modal,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewInstance,
  ViewProps,
  ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Animated, cubicBezier, useReducedMotion } from "./animated";
import { useStayInPlace } from "./PageScroll";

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

/** On the website, moves the page just far enough that all of this can be seen, once it is there. */
export function ComeIntoView({
  when = true,
  children,
}: {
  when?: boolean;
  children: ReactNode;
}) {
  const isStill = useReducedMotion();
  const view = useRef<ViewInstance>(null);
  useEffect(() => {
    if (!when || Platform.OS !== "web") return;
    (view.current as unknown as HTMLElement).scrollIntoView({
      block: "nearest",
      behavior: isStill ? "auto" : "smooth",
    });
  }, [isStill, when]);
  return (
    <View ref={view} className="web:scroll-my-6">
      {children}
    </View>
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
 * starts over each time it opens. In a `PageScroll` its title stays where it was
 * pressed, also when a drawer above it closes at the same time.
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
  const view = useRef<ViewInstance>(null);
  const wasOpenBefore = useRef(open);
  const stayInPlace = useStayInPlace();
  if (open !== wasOpen) {
    setWasOpen(open);
    setSlides(!isStill);
    if (open) setIsShown(true);
  }

  useLayoutEffect(() => {
    if (open === wasOpenBefore.current) return;
    wasOpenBefore.current = open;
    if (open) return stayInPlace(view.current, TURN_MS + 100);
  }, [open, stayInPlace]);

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
    <View ref={view} collapsable={false}>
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
              shownHeight === "auto"
                ? undefined
                : "absolute left-0 right-0 top-0"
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
    </View>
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

/** Something over the page: there while it can be seen, and in its place a moment later, so that it moves. */
const useOverPage = (open: boolean) => {
  const isStill = useReducedMotion();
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
  return { isThere, isIn, moves };
};

/** The page behind it, darker. A press closes what is over it. */
const Backdrop = ({
  isIn,
  moves,
  label,
  onPress,
}: {
  isIn: boolean;
  moves: ReturnType<typeof useOverPage>["moves"];
  label: string;
  onPress: () => void;
}) => (
  <Animated.View
    style={{
      ...StyleSheet.absoluteFill,
      opacity: isIn ? 1 : 0,
      transitionProperty: "opacity",
      ...moves,
    }}
  >
    <Pressable
      aria-label={label}
      className="flex-1 bg-[rgba(18,16,20,0.45)] web:cursor-auto"
      onPress={onPress}
    />
  </Animated.View>
);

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
  const { isThere, isIn, moves } = useOverPage(open);
  return (
    <Modal transparent visible={isThere} onRequestClose={onClose}>
      <View className="flex-1">
        <Backdrop
          isIn={isIn}
          moves={moves}
          label={closeLabel}
          onPress={onClose}
        />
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

interface SheetProps {
  open: boolean;
  onClose: () => void;
  /** What a screen reader calls the page behind it, which closes it. */
  closeLabel: string;
  children: ReactNode;
}

/** What to keep free inside a `Sheet`. The iPhone's own begins below the clock. */
export const useSheetInsets = () => {
  const { top, bottom } = useSafeAreaInsets();
  return { top: Platform.OS === "web" ? top : 8, bottom };
};

/** The iPhone's own, which closes with a swipe down too. An iPad shows it as a window. */
function AppSheet({ open, onClose, children }: SheetProps) {
  return (
    <Modal
      visible={open}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      {children}
    </Modal>
  );
}

/** Comes up over the page to pick something: all of a phone, and a window on a laptop. */
export const Sheet = Platform.OS === "web" ? WebSheet : AppSheet;

function WebSheet({ open, onClose, closeLabel, children }: SheetProps) {
  const { isThere, isIn, moves } = useOverPage(open);
  const wide = useWideScreen();
  return (
    <Modal transparent visible={isThere} onRequestClose={onClose}>
      <View className={wide ? "flex-1 items-center justify-center" : "flex-1"}>
        <Backdrop
          isIn={isIn}
          moves={moves}
          label={closeLabel}
          onPress={onClose}
        />
        <Animated.View
          style={{
            width: "100%",
            height: wide ? "86%" : "100%",
            maxWidth: wide ? 600 : undefined,
            maxHeight: wide ? 820 : undefined,
            borderRadius: wide ? 22 : 0,
            overflow: "hidden",
            opacity: isIn ? 1 : 0,
            transform: [{ translateY: isIn ? 0 : 60 }],
            transitionProperty: ["opacity", "transform"],
            ...moves,
          }}
        >
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

/** A small window over the page, as tall as what is in it. */
export function Popup({
  open,
  onClose,
  closeLabel,
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** What a screen reader calls the page behind it, which closes it. */
  closeLabel: string;
  children: ReactNode;
}) {
  const { isThere, isIn, moves } = useOverPage(open);
  const wide = useWideScreen();
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent visible={isThere} onRequestClose={onClose}>
      <View
        className={cn("flex-1 items-center px-4", wide && "justify-center")}
        // On a phone it stands high enough for the keyboard below it.
        style={wide ? undefined : { paddingTop: insets.top + 24 }}
      >
        <Backdrop
          isIn={isIn}
          moves={moves}
          label={closeLabel}
          onPress={onClose}
        />
        <Animated.View
          style={{
            width: "100%",
            maxWidth: 440,
            maxHeight: "92%",
            opacity: isIn ? 1 : 0,
            transform: [{ translateY: isIn ? 0 : 24 }],
            transitionProperty: ["opacity", "transform"],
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
 * has the iPhone's own transitions.
 */
export function PageFade({ children }: { children: ReactNode }) {
  if (Platform.OS !== "web") return children;
  return <View className="page-fade flex-1">{children}</View>;
}
