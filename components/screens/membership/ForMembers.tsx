import { useMaySell } from "~/api/membership";
import { useSession } from "~/components/contexts/session";
import { Button } from "~/components/ui/Button";
import { Text } from "~/components/ui/Text";
import { signInFor } from "~/lib/signIn";
import { cn } from "~/lib/utils";
import { useRouter } from "expo-router";
import { View } from "react-native";

const LOOKS = {
  main: ["strong", "outline"],
  /** Where something else on the page matters more. */
  quiet: ["outline", "outline"],
  coral: ["deep", "tile"],
} as const;

/** What people without a membership see in place of something that comes with it. */
export const ForMembers = ({
  text,
  appText = "Already a member?",
  to,
  look = "main",
  className,
}: {
  text: string;
  /** Instead of `text` in an iPhone app that doesn't sell it, which can't say how to get it either. */
  appText?: string;
  /** This page, where a member goes on after signing in. */
  to: string;
  look?: keyof typeof LOOKS;
  /** For the text. */
  className?: string;
}) => {
  const router = useRouter();
  const { session } = useSession();
  const maySell = useMaySell();
  const [main, other] = LOOKS[look];
  return (
    <View className="gap-3">
      <Text
        className={cn(
          "text-[17px] leading-6",
          look === "coral" && "text-ink",
          className,
        )}
      >
        {maySell ? text : appText}
      </Text>
      {(maySell || !session) && (
        <View className="w-full max-w-[440px] flex-row gap-2.5">
          {!session && (
            <Button
              look={maySell ? other : main}
              className="flex-1 px-2"
              onPress={() => {
                router.push(signInFor(to));
              }}
            >
              Sign In
            </Button>
          )}
          {maySell && (
            <Button
              look={main}
              className="flex-[2] px-2"
              onPress={() => {
                router.push("/membership");
              }}
            >
              See the Membership
            </Button>
          )}
        </View>
      )}
    </View>
  );
};
