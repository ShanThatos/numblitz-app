/**
 * Pass this as `onPress` to a Pressable that acts in `onPressIn`.
 *
 * On the web, a Pressable waits 50 ms before it calls `onPressIn`. If the press
 * ends sooner, it calls `onPressIn` on release, but only when `onPress` is set.
 * Without this, quick clicks and trackpad taps do nothing.
 */
export const allowQuickPress = () => undefined;
