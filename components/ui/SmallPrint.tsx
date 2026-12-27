import { COMPANY, COMPANY_SITE } from "~/lib/company";
import { cn } from "~/lib/utils";
import { Link } from "expo-router";
import { Platform, View } from "react-native";
import { PrivacyLink } from "./PrivacyLink";
import { Text } from "./Text";

/** At the end of a page: who runs NumBlitz, and the privacy policy. */
export const SmallPrint = ({
  className,
  hasPrivacy = true,
}: {
  className?: string;
  /** Not where the page already links to it. */
  hasPrivacy?: boolean;
}) => (
  <View className={cn("gap-1.5", className)}>
    {hasPrivacy && <PrivacyLink />}
    <Text className="text-[13px] leading-[18px] text-soft">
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
