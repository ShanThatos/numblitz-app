import { useColors } from "~/lib/theme";
import { TextInput, TextInputProps, View } from "react-native";
import { fontFamily, Text } from "./Text";

interface TextFieldProps extends Omit<TextInputProps, "aria-label"> {
  label: string;
}

export function TextField({ label, ...props }: TextFieldProps) {
  const colors = useColors();
  return (
    <View className="gap-1.5">
      <Text className="text-[17px] font-semibold">{label}</Text>
      <TextInput
        aria-label={label}
        className="h-14 rounded-2xl border border-line bg-card px-3.5 focus:border-fg web:outline-none"
        style={{
          color: colors.fg,
          fontFamily: fontFamily(500),
          fontSize: 19,
        }}
        {...props}
      />
    </View>
  );
}
