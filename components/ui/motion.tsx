import {
  ReactNode,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import useIsDrawn from "~/hooks/use-is-drawn";
import useWideScreen from "~/hooks/use-wide-screen";
import { cn } from "~/lib/utils";
import {
  AccessibilityInfo,
  Modal,
  Platform,
  Pressable,
  StyleProp,
  View,
  ViewInstance,
  ViewProps,
  ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useStayInPlace } from "./PageScroll";

/** How long a `move` takes, as in `global.css`. */
const MOVE_MS = 220;

// The website's router hides pages with `display: none`, and a browser would run
// their animations again each time somebody comes back.
if (Platform.OS === "web" && typeof document !== "undefined") {
  document.addEventListener("animationend", ({ animationName, target }) => {
    if (animationName === "slide-away") return;
    (target as HTMLElement).style.animationName = "none";
  });
}

const STARTS = {
  below: "animate-appear-below",
  right: "animate-appear-right",
  small: "animate-appear-small",
  still: "animate-appear",
  change: "animate-change",
  rise: "animate-rise",
  pop: "animate-pop",
  bump: "animate-bump",
  shake: "animate-shake",
};

const inMs = (time: number) => `${time.toString()}ms`;

interface AppearProps {
  children?: ReactNode;
  when?: boolean;
  from?: keyof typeof STARTS;
  delay?: number;
  duration?: number;
  className?: string;
  style?: ViewStyle;
}

export function Appear({
  children,
  when = true,
  from = "below",
  delay,
  duration,
  className,
  style,
}: AppearProps) {
  const [isFirst] = useState(!useIsDrawn());
  return (
    <View
      // Without `will-change-animation`, iOS would draw the children anew
      // whenever `when` changes.
      className={cn(
        "will-change-animation",
        when && !isFirst && STARTS[from],
        from !== "still" && "motion-reduce:animate-none",
        className,
      )}
      style={{
        ...style,
        ...(delay && { animationDelay: inMs(delay) }),
        ...(duration && { animationDuration: inMs(duration) }),
      }}
    >
      {children}
    </View>
  );
}

export function SlideIn({
  when,
  className,
  children,
}: {
  when: boolean;
  className?: string;
  children: ReactNode;
}) {
  const [slides] = useState(when);
  return (
    <View
      className={cn(
        "motion-reduce:animate-none",
        slides && "animate-slide-up",
        className,
      )}
    >
      {children}
    </View>
  );
}

const LEAVE_MS = 240;

export function SlideAway({ children }: { children: ReactNode }) {
  const [isGone, setIsGone] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsGone(true);
    }, LEAVE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, []);
  if (isGone) return null;
  return (
    <View
      aria-hidden
      className="pointer-events-none absolute right-0 bottom-0 left-0 animate-slide-away motion-reduce:hidden"
    >
      {children}
    </View>
  );
}

export function ComeIntoView({
  when = true,
  children,
}: {
  when?: boolean;
  children: ReactNode;
}) {
  const view = useRef<ViewInstance>(null);
  useEffect(() => {
    if (!when || Platform.OS !== "web") return;
    const element = view.current as unknown as HTMLElement;
    void AccessibilityInfo.isReduceMotionEnabled().then((isStill) => {
      element.scrollIntoView({
        block: "nearest",
        behavior: isStill ? "auto" : "smooth",
      });
    });
  }, [when]);
  return (
    <View ref={view} className="web:scroll-my-6">
      {children}
    </View>
  );
}

export const Turn = ({
  on,
  children,
}: {
  on: boolean;
  children: ReactNode;
}) => (
  <View
    className={cn("transition-transform move", on ? "rotate-180" : "rotate-0")}
  >
    {children}
  </View>
);

export function Drawer({
  open,
  keepsPlace = true,
  children,
}: {
  open: boolean;
  /** What was pressed stays where it is while the page around it moves. */
  keepsPlace?: boolean;
  children: ReactNode;
}) {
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
    setSlides(true);
    if (open) setIsShown(true);
  }

  const keepPlace = useEffectEvent(() =>
    stayInPlace(view.current, MOVE_MS + 100),
  );
  useLayoutEffect(() => {
    if (open === wasOpenBefore.current) return;
    wasOpenBefore.current = open;
    if (open && keepsPlace) return keepPlace();
  }, [keepsPlace, open]);

  useEffect(() => {
    if (open || !isShown) return;
    const timer = setTimeout(() => {
      setIsShown(false);
      setHeight(undefined);
    }, MOVE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [isShown, open]);

  const shownHeight = open ? (height ?? (slides ? 0 : "auto")) : 0;
  return (
    <View ref={view} collapsable={false}>
      <View
        aria-hidden={!open}
        className={cn(
          "overflow-hidden move",
          slides ? "transition-[height]" : "transition-none",
        )}
        style={{ height: shownHeight }}
      >
        {isShown && (
          <View
            // On iOS nothing in a drawer of no height has a height itself, unless
            // it is absolute. So this can always tell how far to open.
            className={
              shownHeight === "auto"
                ? undefined
                : "absolute top-0 right-0 left-0"
            }
            onLayout={({ nativeEvent: { layout } }) => {
              // A page of the website that isn't on top is hidden, which makes it 0.
              if (layout.height) setHeight(layout.height);
            }}
          >
            {children}
          </View>
        )}
      </View>
    </View>
  );
}

export const Pulse = ({ className, ...props }: ViewProps) => (
  <View
    {...props}
    className={cn("animate-pulse motion-reduce:animate-none", className)}
  />
);

export const Placeholder = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <Appear from="still" delay={150} className={className}>
    <Pulse
      accessible
      role="progressbar"
      aria-label="Loading"
      className={className}
    >
      {children}
    </Pulse>
  </Appear>
);

export const useOverPage = (open: boolean) => {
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
      open ? 20 : MOVE_MS,
    );
    return () => {
      clearTimeout(timer);
    };
  }, [isThere, open]);

  return { isThere, isIn };
};

export const Backdrop = ({
  isIn,
  label,
  onPress,
  className,
  style,
}: {
  isIn: boolean;
  label: string;
  onPress: () => void;
  className?: string;
  style?: StyleProp<ViewStyle>;
}) => (
  <View
    className={cn(
      "absolute inset-0 transition-opacity move",
      isIn ? "opacity-100" : "opacity-0",
      className,
    )}
    style={style}
  >
    <Pressable
      aria-label={label}
      className="flex-1 bg-[rgba(18,16,20,0.45)] web:cursor-auto"
      onPress={onPress}
    />
  </View>
);

interface SheetProps {
  open: boolean;
  onClose: () => void;
  closeLabel: string;
  children: ReactNode;
}

export const useSheetInsets = () => {
  const { top, bottom } = useSafeAreaInsets();
  return { top: Platform.OS === "web" ? top : 8, bottom };
};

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

export const Sheet = Platform.OS === "web" ? WebSheet : AppSheet;

function WebSheet({ open, onClose, closeLabel, children }: SheetProps) {
  const { isThere, isIn } = useOverPage(open);
  return (
    <Modal transparent visible={isThere} onRequestClose={onClose}>
      <View className="flex-1 wide:items-center wide:justify-center">
        <Backdrop isIn={isIn} label={closeLabel} onPress={onClose} />
        <View
          className={cn(
            "h-full w-full overflow-hidden transition move wide:h-[86%] wide:max-h-[820px] wide:max-w-[600px] wide:rounded-[22px]",
            isIn ? "translate-y-0 opacity-100" : "translate-y-[60px] opacity-0",
          )}
        >
          {children}
        </View>
      </View>
    </Modal>
  );
}

export function Popup({
  open,
  onClose,
  closeLabel,
  children,
}: {
  open: boolean;
  onClose: () => void;
  closeLabel: string;
  children: ReactNode;
}) {
  const { isThere, isIn } = useOverPage(open);
  const wide = useWideScreen();
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent visible={isThere} onRequestClose={onClose}>
      <View
        className="flex-1 items-center px-4 wide:justify-center"
        style={wide ? undefined : { paddingTop: insets.top + 24 }}
      >
        <Backdrop isIn={isIn} label={closeLabel} onPress={onClose} />
        <View
          className={cn(
            "max-h-[92%] w-full max-w-[440px] transition move",
            isIn ? "translate-y-0 opacity-100" : "translate-y-[24px] opacity-0",
          )}
        >
          {children}
        </View>
      </View>
    </Modal>
  );
}

export function PageFade({ children }: { children: ReactNode }) {
  const [isFirst] = useState(!useIsDrawn());
  if (Platform.OS !== "web") return children;
  return (
    <View
      className={cn(
        "page-cover flex-1 bg-page",
        !isFirst && "animate-page-fade motion-reduce:animate-none",
      )}
    >
      {children}
    </View>
  );
}

/** The section that is left stays under the next one until that has faded in. */
export function SectionFade({
  isShown,
  children,
}: {
  isShown: boolean;
  children: ReactNode;
}) {
  const [isFirst] = useState(!useIsDrawn());
  return (
    <View
      className={cn(
        "flex-1 bg-page ease-out motion-reduce:animate-none",
        isShown
          ? "opacity-100 transition-opacity duration-180"
          : "invisible opacity-0 transition-[opacity,visibility] delay-180 duration-0",
        !isFirst && "animate-page-fade",
      )}
    >
      {children}
    </View>
  );
}
