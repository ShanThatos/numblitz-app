import {
  ComponentProps,
  ReactElement,
  useEffect,
  useRef,
  useState,
} from "react";
import { View, ViewProps } from "react-native";
import {
  GestureDetector,
  GestureHandlerRootView,
  useManualGesture,
} from "react-native-gesture-handler";

interface KeyTouchesProps {
  onDown: () => void;
  onUp: () => void;
  children: ReactElement<ViewProps>;
}

/**
 * React Native watches all fingers with one recognizer. When the last finger
 * leaves, iOS has to make that one ready again, and a finger that comes down
 * before that is never seen. Two fast thumbs do that all the time, so each key
 * has a recognizer of its own.
 */
export default function KeyTouches({
  onDown,
  onUp,
  children,
}: KeyTouchesProps) {
  const latest = useRef({ onDown, onUp });
  useEffect(() => {
    latest.current = { onDown, onUp };
  });
  // The same object each time, or every digit would set up all keys anew.
  const [config] = useState(() => {
    const up = () => {
      latest.current.onUp();
    };
    return {
      disableReanimated: true,
      onTouchesDown: () => {
        latest.current.onDown();
      },
      onTouchesUp: up,
      onTouchesCancel: up,
    };
  });
  return (
    <GestureDetector gesture={useManualGesture(config)}>
      {children}
    </GestureDetector>
  );
}

export const KeyArea = (props: ComponentProps<typeof View>) => (
  <GestureHandlerRootView {...props} />
);
