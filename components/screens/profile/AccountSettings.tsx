import { useMaySell, useMembership } from "~/api/membership";
import { useParentEmail, useProfile } from "~/api/profile";
import { useSession } from "~/components/contexts/session";
import { Button } from "~/components/ui/Button";
import { Icon } from "~/components/ui/Icon";
import { LinkRows } from "~/components/ui/LinkRows";
import { Text } from "~/components/ui/Text";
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
      <Text role="heading" aria-level={2} className="font-bold text-xl">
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
              "group h-11 items-center justify-center rounded-xl px-2 active:scale-[0.96] active:opacity-70 aria-checked:bg-strong",
              value === "system" ? "flex-[1.5]" : "flex-1",
            )}
          >
            <Text className="font-semibold text-[15px] chosen:text-onstrong">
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
  const { data } = useMembership();
  const maySell = useMaySell();
  if (!data) return null;
  const note =
    membershipNote(data) || (Platform.OS === "web" ? "Not a member yet" : "");
  if (!note) return null;
  return (
    <View className="gap-2.5">
      <Text role="heading" aria-level={2} className="font-bold text-xl">
        Membership
      </Text>
      <View className="gap-2.5 wide:flex-row wide:items-center wide:gap-3">
        <Text className="text-[17px] wide:flex-1">{note}</Text>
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
  const name = fullName?.trim() ?? "";
  const level = levelFor(null, grade);
  const isKnown = !!name && !!grade;
  return (
    <View className="gap-2.5">
      <Text role="heading" aria-level={2} className="font-bold text-xl">
        Student
      </Text>
      <View className="gap-3.5 rounded-[20px] bg-pale p-4">
        <View className="flex-row items-center gap-3.5">
          <View className="size-14 items-center justify-center rounded-full bg-coral">
            {name ? (
              <Text className="font-bold text-2xl text-ink">
                {name.charAt(0).toUpperCase()}
              </Text>
            ) : (
              <Icon as={User} size={28} className="text-ink" />
            )}
          </View>
          <View className="flex-1">
            <Text className="font-bold text-[22px] leading-7">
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
              <Text className="font-semibold underline">Parent Page</Text>
            </Link>
          </View>
        )}
      </View>
    </View>
  );
};

export function useAccountLoading() {
  const { session, loading } = useSession();
  const answers = [useProfile(), useParentEmail(), useMembership()];
  return loading || (!!session && answers.some(({ isLoading }) => isLoading));
}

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
