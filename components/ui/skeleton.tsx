import * as React from "react";
import { cn } from "~/lib/utils";
import { StyleProp, View, ViewProps, ViewStyle } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

const duration = 1000;

interface SkeletonProps extends Omit<ViewProps, "style"> {
  /** Places the placeholder in its parent, for example with flexGrow. */
  containerStyle?: StyleProp<ViewStyle>;
}

function Skeleton({ className, containerStyle, ...props }: SkeletonProps) {
  const sv = useSharedValue(1);

  React.useEffect(() => {
    sv.value = withRepeat(
      withSequence(withTiming(0.5, { duration }), withTiming(1, { duration })),
      -1,
    );
  }, [sv]);

  const style = useAnimatedStyle(() => ({
    opacity: sv.value,
  }));

  return (
    // On iOS, an animated view loses its class names, so a plain one has them.
    <Animated.View style={[containerStyle, style]}>
      <View
        className={cn("rounded-md bg-secondary dark:bg-muted", className)}
        {...props}
      />
    </Animated.View>
  );
}

export { Skeleton };
