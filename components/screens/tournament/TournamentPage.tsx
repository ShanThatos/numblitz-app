import { ReactNode } from "react";
import { useSession } from "~/components/contexts/session";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { SplitPagePlaceholder } from "~/components/ui/Placeholders";
import { Text } from "~/components/ui/Text";
import { signInFor } from "~/lib/signIn";
import { useRouter } from "expo-router";
import { View } from "react-native";

/** Shows a student's own page once it is loaded, to people who are signed in. */
export function TournamentPage({
  ready,
  failed,
  onRetry,
  placeholder = <SplitPagePlaceholder />,
  children,
}: {
  ready: boolean;
  failed: boolean;
  onRetry: () => void;
  /** Shown while it loads. */
  placeholder?: ReactNode;
  children: ReactNode;
}) {
  const router = useRouter();
  const { session, loading } = useSession();
  if (ready && session) return children;
  return (
    <View className="flex-1 bg-page">
      {session || loading ? (
        <Loading parent="/tournament" failed={failed} onRetry={onRetry}>
          {placeholder}
        </Loading>
      ) : (
        <View className="flex-1 items-center justify-center gap-4 p-10">
          <Text className="text-center text-lg">
            Sign in to open this test.
          </Text>
          <Button
            onPress={() => {
              // It leads to all their tests.
              router.push(signInFor("/tournament"));
            }}
          >
            Sign In
          </Button>
        </View>
      )}
    </View>
  );
}
