import { Text } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { Image, ImageSource } from "expo-image";
import { Pressable } from "react-native";

interface SignInButtonProps {
  name: string;
  logo: ImageSource;
  /** For a logo in one color, which must show on dark too. */
  isPlainLogo?: boolean;
  loading: boolean;
  onPress: () => void;
}

export const SignInButton = ({
  name,
  logo,
  isPlainLogo,
  loading,
  onPress,
}: SignInButtonProps) => {
  const colors = useColors();
  return (
    <Pressable
      role="button"
      className={cn(
        "h-14 flex-row items-center justify-center gap-3 rounded-2xl border-[1.5px] border-line bg-card px-5 active:scale-[0.98] active:opacity-70 web:transition web:duration-150",
        loading && "opacity-60",
      )}
      disabled={loading}
      onPress={onPress}
    >
      <Image
        style={{ width: 28, height: 28 }}
        source={logo}
        tintColor={isPlainLogo ? colors.fg : undefined}
      />
      <Text className="text-[17px] font-semibold">Continue with {name}</Text>
    </Pressable>
  );
};
