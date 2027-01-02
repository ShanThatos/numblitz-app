import { Text } from "~/components/ui/Text";
import { Platform } from "react-native";

/**
 * Apple's rule 5.1.2: name the company whose AI gets the messages, and ask
 * first.
 */
export const AboutAi = () =>
  Platform.OS === "web" ? null : (
    <Text className="leading-6 text-soft">
      Messages and photos for the tutor go to Anthropic, the company that makes
      the AI. We don’t send it a name or email.
    </Text>
  );
