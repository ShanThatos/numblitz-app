import { useState } from "react";
import { useColors } from "~/lib/theme";
import { TextInputProps, View } from "react-native";
import { fontFamily, Text } from "./Text";
import { TextBox } from "./TextBox";

interface TextFieldProps extends Omit<TextInputProps, "aria-label"> {
  label: string;
}

export function TextField({ label, defaultValue, ...props }: TextFieldProps) {
  const colors = useColors();
  // On iOS a new `defaultValue` replaces the text, even while someone types.
  // That moves the cursor and loses letters, so only the first one counts.
  const [first] = useState(defaultValue);
  return (
    <View className="gap-1.5">
      <Text className="text-[17px] font-semibold">{label}</Text>
      <TextBox
        aria-label={label}
        className="h-14 rounded-2xl border border-line bg-card px-3.5 focus:border-tick web:outline-none"
        style={{
          color: colors.fg,
          fontFamily: fontFamily(500),
          fontSize: 19,
        }}
        defaultValue={first}
        {...props}
      />
    </View>
  );
}
