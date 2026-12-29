import { useState } from "react";
import { NewGift, useChangeGiven, useGiven } from "~/api/membership";
import { messageFor } from "~/api/tournaments";
import { useSession } from "~/components/contexts/session";
import { Problem } from "~/components/screens/tournament/Problem";
import { TestCard } from "~/components/screens/tournament/TestCard";
import { Button } from "~/components/ui/Button";
import { Loading } from "~/components/ui/Loading";
import { PlainPage } from "~/components/ui/PlainPage";
import { Text } from "~/components/ui/Text";
import { TextField } from "~/components/ui/TextField";
import { membershipDay } from "~/lib/membership";
import { cn } from "~/lib/utils";
import { Pressable, View } from "react-native";

function Choice<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: [T, string][];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View className="gap-1.5">
      <Text className="text-[17px] font-semibold">{label}</Text>
      <View
        role="radiogroup"
        aria-label={label}
        className="flex-row gap-1 rounded-2xl border border-line bg-card p-1"
      >
        {options.map(([option, name]) => (
          <Pressable
            key={option}
            role="radio"
            aria-checked={value === option}
            onPress={() => {
              onChange(option);
            }}
            className={cn(
              "h-11 flex-1 items-center justify-center rounded-xl px-2 active:opacity-70",
              value === option && "bg-strong",
            )}
          >
            <Text
              className={cn(
                "text-[15px] font-semibold",
                value === option && "text-onstrong",
              )}
            >
              {name}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const Give = () => {
  const { data, error, refetch } = useGiven();
  const change = useChangeGiven();
  const [kind, setKind] = useState<"person" | "group">("person");
  const [months, setMonths] = useState(2);
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [places, setPlaces] = useState("30");

  if (error) {
    return (
      <Problem>
        {"status" in error && error.status === 404
          ? "This page is only for the owner of NumBlitz."
          : messageFor(error)}
      </Problem>
    );
  }
  if (!data) return <Loading onRetry={() => void refetch()} />;

  const gift: NewGift =
    kind === "person"
      ? { email, months }
      : { note, places: Number(places), months };
  const { variables } = change;
  const stopping =
    change.isPending && variables?.path === "/stop"
      ? Object.values(variables.body)[0]
      : undefined;
  const stopButton = (
    body: { email: string } | { code: string },
    name: string,
  ) => (
    <Button
      small
      look="outline"
      aria-label={`Stop ${name}`}
      loading={stopping === name}
      disabled={change.isPending}
      onPress={() => {
        change.mutate({ path: "/stop", body });
      }}
    >
      Stop
    </Button>
  );
  return (
    <>
      <Choice
        label="For"
        options={[
          ["person", "One Person"],
          ["group", "A Group"],
        ]}
        value={kind}
        onChange={setKind}
      />
      {kind === "person" ? (
        <TextField
          key="email"
          label="Their Email Address"
          onChangeText={setEmail}
          inputMode="email"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
        />
      ) : (
        <>
          <TextField
            key="note"
            label="Who It Is For"
            placeholder="Such as January classes"
            onChangeText={setNote}
            maxLength={100}
            autoComplete="off"
          />
          <TextField
            key="places"
            label="How Many People"
            defaultValue={places}
            onChangeText={setPlaces}
            inputMode="numeric"
            maxLength={3}
          />
        </>
      )}
      <Choice
        label="How Long"
        options={[1, 2, 3, 6, 12].map((x): [number, string] => [
          x,
          `${x.toString()} mo`,
        ])}
        value={months}
        onChange={setMonths}
      />
      <Problem>{change.error ? messageFor(change.error) : ""}</Problem>
      <Button
        loading={change.isPending && variables?.path === "/give"}
        disabled={change.isPending}
        onPress={() => {
          change.mutate({ path: "/give", body: gift });
        }}
      >
        {kind === "person" ? "Give Free Membership" : "Make a Code"}
      </Button>
      <Text className="text-[15px] leading-[21px] text-soft">
        {kind === "person"
          ? "It starts when they sign in with this email, even if they’re new. We don’t email them, so let them know."
          : "Each student opens numblitz.app/membership, taps “Have a membership code?”, signs in and enters it once. It ends for all of them on the same day."}
      </Text>
      {data.gifts.map(({ email, free_until: until }) => (
        <TestCard
          key={email}
          title={email}
          note={`Free until ${membershipDay(until)}`}
        >
          {stopButton({ email }, email)}
        </TestCard>
      ))}
      {data.codes.map(({ code, note, places, used, free_until: until }) => (
        <TestCard
          key={code}
          title={code}
          note={`${note}: ${used.toString()} of ${places.toString()} used, free until ${membershipDay(until)}`}
        >
          {stopButton({ code }, code)}
        </TestCard>
      ))}
    </>
  );
};

/** For the owner: the full membership for free, for anyone and for as long as wanted. */
export default function GiveScreen() {
  const { session, loading } = useSession();
  return (
    <PlainPage title="Give a Free Membership" parent="/membership">
      {session ? (
        <Give />
      ) : loading ? (
        <Loading />
      ) : (
        <Text className="text-lg">Sign in first.</Text>
      )}
    </PlainPage>
  );
}
