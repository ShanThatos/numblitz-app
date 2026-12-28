import { Placeholder } from "~/components/ui/motion";
import { Bar } from "~/components/ui/Placeholders";
import { View } from "react-native";

/** A conversation that isn't there yet: what the student said on the right, the tutor's words on the left. */
export const ChatPlaceholder = () => (
  <Placeholder>
    <View className="gap-6">
      {[0, 1].map((i) => (
        <View key={i} className="gap-6">
          <View className="h-12 w-3/5 self-end rounded-[18px] rounded-br-md bg-pale" />
          <View className="mr-4 gap-3">
            <Bar className="w-4/5" />
            <View className="h-24 rounded-[18px] border border-line bg-card" />
            <Bar className="w-1/2" />
          </View>
        </View>
      ))}
    </View>
  </Placeholder>
);

/** The names of past chats. */
export const NamesPlaceholder = () => (
  <Placeholder>
    <View className="gap-6 px-5 pt-4">
      {["w-4/5", "w-3/5", "w-2/3", "w-1/2"].map((width) => (
        <Bar key={width} className={width} />
      ))}
    </View>
  </Placeholder>
);
