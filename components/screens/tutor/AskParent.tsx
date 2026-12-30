import { Button } from "~/components/ui/Button";
import { PlainPage } from "~/components/ui/PlainPage";
import { Text } from "~/components/ui/Text";
import { useRouter } from "expo-router";
import { AboutAi } from "./AboutAi";

/** The tutor needs a parent's yes, which is one for everything: see app/parent/ask.tsx. */
export function AskParent({
  name,
}: {
  /** The student's first name. */
  name: string | null;
}) {
  const router = useRouter();
  return (
    <PlainPage title="A Parent’s Permission" parent="/">
      <Text className="text-lg leading-7">
        The tutor is an AI, so a parent has to say yes before{" "}
        {name ?? "a student"} can use it. They do this only once, for everything
        on NumBlitz.
      </Text>
      <AboutAi />
      <Button
        onPress={() => {
          router.push("/parent/ask");
        }}
      >
        Ask a Parent
      </Button>
    </PlainPage>
  );
}
