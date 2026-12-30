import { Text } from "~/components/ui/Text";
import { Platform } from "react-native";

/**
 * For whoever is about to say yes. Apple wants an app to name the company whose AI gets the messages, and
 * to ask first (rule 5.1.2). On the website the email to the parent and the privacy policy say it.
 */
export const AboutAi = () =>
  Platform.OS === "web" ? null : (
    <Text className="leading-6 text-soft">
      Messages and photos for the tutor go to Anthropic, the company that makes
      the AI. We don’t send it a name or email.
    </Text>
  );
