import { useEffect, useEffectEvent, useState } from "react";
import useWindowSize from "~/hooks/use-window-size";
import { Modal, View, ViewInstance } from "react-native";
import { Animated } from "./animated";
import { Backdrop, useOverPage } from "./motion";

import type { SidePanelProps } from "./SidePanel";

const SWIPE_PART = 0.4;
/** Browsers use swipes from the edges of the screen to go back and forward. */
const BROWSER_EDGE = 32;
const REST_MS = 400;
const FLICK = 0.3;

interface Swipe {
  direction: 1 | -1;
  canStart: (x: number) => boolean;
  onMove: (distance: number) => void;
  onEnd: (distance: number, speed: number) => void;
}

const useSwipe = (view: ViewInstance | null, swipe: Swipe) => {
  const canStart = useEffectEvent(swipe.canStart);
  const onDrag = useEffectEvent(swipe.onMove);
  const onLetGo = useEffectEvent(swipe.onEnd);
  const { direction } = swipe;
  useEffect(() => {
    if (!view) return;
    const element = view as unknown as HTMLElement;
    let start: { x: number; y: number; time: number } | null = null;
    let from: number | null = null;
    let lately: { x: number; time: number }[] = [];

    const end = (isOff: boolean, now = 0) => {
      // One that stopped before it let go has no speed.
      lately = lately.filter(
        (at, i) => now - at.time < 100 || i === lately.length - 1,
      );
      const last = lately.at(-1);
      if (from !== null && last) {
        const first = lately[0];
        const time = last.time - first.time;
        onLetGo(
          isOff ? 0 : last.x - from,
          isOff || !time ? 0 : (last.x - first.x) / time,
        );
      }
      start = null;
      from = null;
      lately = [];
    };
    const onStart = ({ touches, timeStamp }: TouchEvent) => {
      if (touches.length > 1) {
        end(true);
        return;
      }
      const { clientX: x, clientY: y } = touches[0];
      if (canStart(x)) start = { x, y, time: timeStamp };
    };
    const onMove = (event: TouchEvent) => {
      if (!start) return;
      const { clientX: x, clientY: y } = event.touches[0];
      const time = event.timeStamp;
      if (from === null) {
        const across = (x - start.x) * direction;
        const down = Math.abs(y - start.y);
        if (down > 10 || across < -10 || time - start.time > REST_MS) {
          start = null;
          return;
        }
        if (across < 10 || across < down * 1.5) return;
        from = x;
      }
      // Or the page would scroll too.
      if (event.cancelable) event.preventDefault();
      lately = [...lately.filter((at) => time - at.time < 100), { x, time }];
      onDrag(x - from);
    };
    const onEnd = ({ timeStamp }: TouchEvent) => {
      end(false, timeStamp);
    };
    const onCancel = () => {
      end(true);
    };
    element.addEventListener("touchstart", onStart, { passive: true });
    element.addEventListener("touchmove", onMove, { passive: false });
    element.addEventListener("touchend", onEnd);
    element.addEventListener("touchcancel", onCancel);
    return () => {
      element.removeEventListener("touchstart", onStart);
      element.removeEventListener("touchmove", onMove);
      element.removeEventListener("touchend", onEnd);
      element.removeEventListener("touchcancel", onCancel);
    };
  }, [direction, view]);
};

export function SidePanel({
  open,
  onOpen,
  onClose,
  closeLabel,
  page,
  children,
}: SidePanelProps) {
  const { width: screen } = useWindowSize();
  const width = Math.min(screen * 0.82, 340);
  const [held, setHeld] = useState<number | null>(null);
  const { isThere, isIn, moves } = useOverPage(open || held !== null);
  const [pageView, setPageView] = useState<ViewInstance | null>(null);
  const [panelView, setPanelView] = useState<ViewInstance | null>(null);

  const letGo = (out: number, speed: number) => {
    setHeld(null);
    const opens = Math.abs(speed) > FLICK ? speed > 0 : out > width / 2;
    if (opens && !open) onOpen();
    if (!opens && open) onClose();
  };
  const within = (out: number) => Math.min(Math.max(out, 0), width);
  useSwipe(pageView, {
    direction: 1,
    canStart: (x) => !open && x > BROWSER_EDGE && x < screen * SWIPE_PART,
    onMove: (distance) => {
      setHeld(within(distance));
    },
    onEnd: letGo,
  });
  useSwipe(panelView, {
    direction: -1,
    canStart: (x) => open && x > BROWSER_EDGE && x < screen - BROWSER_EDGE,
    onMove: (distance) => {
      setHeld(within(width + distance));
    },
    onEnd: (distance, speed) => {
      letGo(width + distance, speed);
    },
  });

  const out = held ?? (isIn ? width : 0);
  const now = held === null ? moves : { ...moves, transitionDuration: 0 };
  return (
    <>
      <View ref={setPageView} className="flex-1">
        {page}
      </View>
      <Modal transparent visible={isThere} onRequestClose={onClose}>
        <View ref={setPanelView} className="flex-1">
          <Backdrop
            isIn={isIn}
            moves={now}
            label={closeLabel}
            onPress={onClose}
            opacity={out / width}
          />
          <Animated.View
            style={{
              width,
              height: "100%",
              transform: [{ translateX: out - width }],
              transitionProperty: "transform",
              ...now,
            }}
          >
            {children}
          </Animated.View>
        </View>
      </Modal>
    </>
  );
}
