import { Text } from "~/components/ui/Text";
import { cn } from "~/lib/utils";
import { Image, ImageSource } from "expo-image";
import { Pressable } from "react-native";

/** Runs before signing in, which goes on only if this gives true. */
export type Prepare = () => Promise<boolean>;

interface SignInButtonProps {
  name: string;
  logo: ImageSource;
  loading: boolean;
  onPress: () => void;
}

export const SignInButton = ({
  name,
  logo,
  loading,
  onPress,
}: SignInButtonProps) => (
  <Pressable
    role="button"
    className={cn(
      "h-14 flex-row items-center justify-center gap-3 rounded-2xl border-[1.5px] border-line bg-[#fff] px-5 active:opacity-70",
      loading && "opacity-60",
    )}
    disabled={loading}
    onPress={onPress}
  >
    <Image style={{ width: 28, height: 28 }} source={logo} />
    <Text className="text-[17px] text-ink font-semibold">
      Sign in with {name}
    </Text>
  </Pressable>
);
