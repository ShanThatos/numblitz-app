import { Text } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { Image, ImageSource } from "expo-image";
import { Pressable } from "react-native";

interface SignInButtonProps {
  name: string;
  logo: ImageSource;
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
      className="h-14 flex-row items-center justify-center gap-3 rounded-2xl border-[1.5px] border-line bg-card px-5 active:scale-[0.98] active:opacity-70 disabled:opacity-60 web:transition web:duration-150"
      disabled={loading}
      onPress={onPress}
    >
      <Image
        style={{ width: 28, height: 28 }}
        source={logo}
        tintColor={isPlainLogo ? colors.fg : undefined}
      />
      <Text className="font-semibold text-[17px]">Continue with {name}</Text>
    </Pressable>
  );
};
