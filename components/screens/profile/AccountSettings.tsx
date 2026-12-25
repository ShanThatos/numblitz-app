import { useMembership } from "~/api/membership";
import { useProfile } from "~/api/profile";
import { useSession } from "~/components/contexts/session";
import { Button } from "~/components/ui/Button";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import { supabase } from "~/lib/clients";
import { membershipNote } from "~/lib/membership";
import { ColorMode, useColorMode } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { useRouter } from "expo-router";
import { Platform, Pressable, View } from "react-native";
import { DeleteAccount } from "./DeleteAccount";

const MODES: [ColorMode, string][] = [
  ["system", "Like my device"],
  ["light", "Light"],
  ["dark", "Dark"],
];

const Colors = () => {
  const { mode, setMode } = useColorMode();
  return (
    <View className="gap-2.5">
      <Text role="heading" aria-level={2} className="text-xl font-bold">
        Colors
      </Text>
      <View
        role="radiogroup"
        aria-label="Colors"
        className="flex-row gap-1 rounded-2xl border border-line bg-card p-1"
      >
        {MODES.map(([value, name]) => (
          <Pressable
            key={value}
            role="radio"
            aria-checked={mode === value}
            onPress={() => {
              setMode(value);
            }}
            className={cn(
              "h-11 items-center justify-center rounded-xl px-2 active:opacity-70",
              value === "system" ? "flex-[1.5]" : "flex-1",
              mode === value && "bg-strong",
            )}
          >
            <Text
              className={cn(
                "text-[15px] font-semibold",
                mode === value && "text-onstrong",
              )}
            >
              {name}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
};

/** Only for those who have a membership or could get one. */
const MembershipRow = () => {
  const router = useRouter();
  const { data } = useMembership();
  const note = data && membershipNote(data);
  if (!data || !note) return null;
  return (
    <View className="gap-2.5">
      <Text role="heading" aria-level={2} className="text-xl font-bold">
        Membership
      </Text>
      <View className="flex-row items-center gap-3">
        <Text className="flex-1 text-[17px]">{note}</Text>
        {Platform.OS === "web" && (
          <Button
            small
            look="outline"
            onPress={() => {
              router.push("/membership");
            }}
          >
            {data.payment ? "Manage or cancel" : "See more"}
          </Button>
        )}
      </View>
    </View>
  );
};

const StudentRow = () => {
  const router = useRouter();
  const { data: profile } = useProfile();
  if (!profile) return null;
  const { full_name: name, grade } = profile.data;
  return (
    <View className="gap-2.5">
      <Text role="heading" aria-level={2} className="text-xl font-bold">
        Student
      </Text>
      <View className="flex-row items-center gap-3">
        <Text className="flex-1 text-[17px]">
          {name && grade
            ? `${name}, grade ${grade.toString()}`
            : "No name and grade yet"}
        </Text>
        <Button
          small
          look="outline"
          onPress={() => {
            router.push("/profile/student");
          }}
        >
          {name && grade ? "Change" : "Add"}
        </Button>
      </View>
    </View>
  );
};

/** The colors, and what someone who is signed in can do with the account. */
export function AccountSettings({ onDeleted }: { onDeleted: () => void }) {
  const { session } = useSession();
  return (
    <>
      {session && <StudentRow />}
      {session && <MembershipRow />}
      <Colors />
      {session && (
        <View className="gap-3">
          <Button
            look="outline"
            // Only here: the student may be taking a test on another device.
            onPress={() => void supabase.auth.signOut({ scope: "local" })}
          >
            Sign out
          </Button>
          <DeleteAccount onDeleted={onDeleted} />
          <PrivacyLink className="self-center" />
        </View>
      )}
    </>
  );
}
