import { useMembership } from "~/api/membership";
import { Text } from "~/components/ui/Text";

export const APPLE_KEEPS_CHARGING =
  "Apple keeps charging you for the membership until you cancel it. In your iPhone’s settings, tap your name, then Subscriptions.";

export const AppleKeepsCharging = () => {
  const payment = useMembership().data?.payment;
  if (payment?.by !== "apple" || payment.ends_at) return null;
  return (
    <Text className="font-semibold leading-[22px]">{APPLE_KEEPS_CHARGING}</Text>
  );
};
