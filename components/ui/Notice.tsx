import { View } from "react-native";
import { Button } from "./Button";
import { Text } from "./Text";

/** What to do next, with its button. */
export const Notice = ({
  role,
  text,
  action,
  onPress,
}: {
  role?: "alert";
  text: string;
  action: string;
  onPress: () => void;
}) => (
  <View
    role={role}
    className="flex-row items-center gap-3 rounded-2xl bg-pale py-2.5 pl-4 pr-2.5"
  >
    <Text className="flex-1 leading-[22px]">{text}</Text>
    <Button small onPress={onPress}>
      {action}
    </Button>
  </View>
);
