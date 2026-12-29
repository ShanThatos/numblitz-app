import { PlainPage } from "~/components/ui/PlainPage";
import { Text } from "~/components/ui/Text";
import { Link } from "expo-router";

/** For a student whose parent turned the tutor off, or asked us to. */
export const TurnedOff = () => (
  <PlainPage title="The tutor is off" parent="/">
    <Text className="text-lg leading-7">
      A parent turned it off. They can turn it on again on their{" "}
      <Link href="/parent">
        <Text className="text-lg leading-7 underline">parent page</Text>
      </Link>
      .
    </Text>
  </PlainPage>
);
