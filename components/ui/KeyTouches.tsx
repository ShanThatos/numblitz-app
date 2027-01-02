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
 * Tells at once when a finger touches the key inside and when it leaves. It needs a
 * `KeyArea` around it.
 *
 * React Native watches all fingers on the screen with one recognizer. When the last finger leaves, iOS
 * first has to make that one ready again, and a finger that comes down before that is never seen. With
 * two thumbs that happens all the time. Here each key has a recognizer of its own.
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
