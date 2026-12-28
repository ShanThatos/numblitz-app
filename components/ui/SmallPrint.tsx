import { COMPANY, COMPANY_SITE } from "~/lib/company";
import { cn } from "~/lib/utils";
import { Link } from "expo-router";
import { Platform, View } from "react-native";
import { Feedback } from "./Feedback";
import { Text } from "./Text";

const STYLE = "text-[13px] leading-[18px] text-soft";

/**
 * The footer of all sections: the privacy policy, which the law wants on the
 * home page, a box for feedback, and who runs NumBlitz. A laptop always shows it at the bottom. On
 * a phone it ends each page.
 */
export const SmallPrint = ({ className }: { className?: string }) => (
  <View
    className={cn(
      "flex-row flex-wrap items-center justify-center gap-x-5 gap-y-1",
      className,
    )}
  >
    <Link href="/privacy" className="py-1">
      <Text className={cn(STYLE, "underline")}>Privacy policy</Text>
    </Link>
    <Feedback className={cn(STYLE, "underline")} />
    <Text className={STYLE}>
      Run by {/* The app is for children, so there it leads nowhere outside. */}
      {Platform.OS === "web" ? (
        <Link href={COMPANY_SITE} target="_blank" className="underline">
          {COMPANY}
        </Link>
      ) : (
        COMPANY
      )}
    </Text>
  </View>
);
