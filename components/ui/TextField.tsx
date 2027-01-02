import { useState } from "react";
import { TextInputProps, View } from "react-native";
import { Text } from "./Text";
import { TextBox } from "./TextBox";

interface TextFieldProps extends Omit<TextInputProps, "aria-label"> {
  label: string;
}

export function TextField({ label, defaultValue, ...props }: TextFieldProps) {
  // On iOS a new `defaultValue` replaces the text, even while someone types.
  // That moves the cursor and loses letters, so only the first one counts.
  const [first] = useState(defaultValue);
  return (
    <View className="gap-1.5">
      <Text className="font-semibold text-[17px]">{label}</Text>
      <TextBox
        aria-label={label}
        className="h-14 rounded-2xl border border-line bg-card px-3.5 font-medium text-[19px] text-fg placeholder:text-soft focus:border-tick web:outline-none"

        defaultValue={first}
        {...props}
      />
    </View>
  );
}
