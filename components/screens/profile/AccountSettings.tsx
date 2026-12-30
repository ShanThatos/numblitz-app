import { useMaySell, useMembership } from "~/api/membership";
import { useParentEmail, useProfile } from "~/api/profile";
import { useSession } from "~/components/contexts/session";
import { Button } from "~/components/ui/Button";
import { LinkRows } from "~/components/ui/LinkRows";
import { Text } from "~/components/ui/Text";
import useWideScreen from "~/hooks/use-wide-screen";
import { supabase } from "~/lib/clients";
import { levelFor } from "~/lib/level";
import { membershipNote } from "~/lib/membership";
import { ColorMode, useColorMode } from "~/lib/theme";
import { LEVELS } from "~/lib/tournament";
import { cn } from "~/lib/utils";
import { store } from "~/modules/store";
import { Link, useRouter } from "expo-router";
import { User } from "lucide-react-native";
import { Platform, Pressable, View } from "react-native";
import { DeleteAccount } from "./DeleteAccount";

const MODES: [ColorMode, string][] = [
  ["system", "Match Device"],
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

/** An iPhone app that sells nothing shows it only to those who have one. No app takes a code. */
const MembershipRow = () => {
  const router = useRouter();
  const wide = useWideScreen();
  const { data } = useMembership();
  const maySell = useMaySell();
  if (!data) return null;
  const note =
    membershipNote(data) || (Platform.OS === "web" ? "Not a member yet" : "");
  if (!note) return null;
  return (
    <View className="gap-2.5">
      <Text role="heading" aria-level={2} className="text-xl font-bold">
        Membership
      </Text>
      <View className={wide ? "flex-row items-center gap-3" : "gap-2.5"}>
        <Text className={cn("text-[17px]", wide && "flex-1")}>{note}</Text>
        {(maySell || (store && data.payment)) && (
          <Button
            small
            look="outline"
            onPress={() => {
              router.push("/membership");
            }}
          >
            {data.payment ? "Manage or Cancel" : "See Membership"}
          </Button>
        )}
      </View>
    </View>
  );
};

const StudentCard = () => {
  const router = useRouter();
  const { data: profile } = useProfile();
  const { data: parentEmail } = useParentEmail();
  if (!profile) return null;
  const { full_name: fullName, grade } = profile.data;
  // Older versions of the app could save a blank one.
  const name = fullName?.trim() ?? "";
  const level = levelFor(null, grade);
  const isKnown = !!name && !!grade;
  return (
    <View className="gap-2.5">
      <Text role="heading" aria-level={2} className="text-xl font-bold">
        Student
      </Text>
      <View className="gap-3.5 rounded-[20px] bg-pale p-4">
        <View className="flex-row items-center gap-3.5">
          <View className="h-14 w-14 items-center justify-center rounded-full bg-coral">
            {name ? (
              <Text className="text-2xl text-ink font-bold">
                {name.charAt(0).toUpperCase()}
              </Text>
            ) : (
              <User size={28} color="#121014" />
            )}
          </View>
          <View className="flex-1">
            <Text className="text-[22px] leading-7 font-bold">
              {name || "No name yet"}
            </Text>
            <Text className="text-[15px] text-soft">
              {grade
                ? `Grade ${grade.toString()}, ${LEVELS[level].toLowerCase()}`
                : "No grade yet"}
            </Text>
          </View>
        </View>
        <Button
          small
          look="outline"
          onPress={() => {
            router.push("/profile/student");
          }}
        >
          {isKnown ? "Edit Name and Grade" : "Add Name and Grade"}
        </Button>
        {parentEmail && (
          <View className="gap-3.5 border-t border-line pt-3.5">
            <View>
              <Text className="text-[15px] text-soft">Parent’s Email</Text>
              <Text className="text-[17px]">{parentEmail}</Text>
            </View>
            <Button
              small
              look="outline"
              onPress={() => {
                router.push("/profile/parent");
              }}
            >
              Change Parent’s Email
            </Button>
            <Link href="/parent" className="self-center py-1">
              <Text className="underline font-semibold">Parent Page</Text>
            </Link>
          </View>
        )}
      </View>
    </View>
  );
};

/** The colors, and what someone who is signed in can do with the account. */
export function AccountSettings({ onDeleted }: { onDeleted: () => void }) {
  const { session } = useSession();
  return (
    <>
      {session && <StudentCard />}
      {session && <MembershipRow />}
      <Colors />
      <LinkRows rows={[{ title: "Help", href: "/support" }]} />
      {session && (
        <View className="gap-3">
          <Button
            look="outline"
            // Only here: the student may be taking a test on another device.
            onPress={() => void supabase.auth.signOut({ scope: "local" })}
          >
            Sign Out
          </Button>
          <DeleteAccount onDeleted={onDeleted} />
        </View>
      )}
    </>
  );
}
