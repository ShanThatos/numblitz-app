import { useContact } from "~/api/contact";
import { cn } from "~/lib/utils";
import { Href, Link } from "expo-router";
import { View } from "react-native";
import { Loading } from "./Loading";
import { Text } from "./Text";

const ContactLink = ({ href, text }: { href: Href; text: string }) => (
  <Link href={href} className="self-start">
    <Text className="text-lg leading-7 underline">{text}</Text>
  </Link>
);

/** Where one line is enough. */
export function ContactEmail() {
  const { data: contact, error, refetch } = useContact();
  if (!contact) {
    return <Loading failed={!!error} onRetry={() => void refetch()} />;
  }
  return <ContactLink href={`mailto:${contact.email}`} text={contact.email} />;
}

export function ContactDetails({ hasName = true }: { hasName?: boolean }) {
  const { data: contact, error, refetch } = useContact();
  if (!contact) {
    return <Loading failed={!!error} onRetry={() => void refetch()} />;
  }
  return (
    <View className="gap-1">
      {hasName && (
        <>
          {contact.company && (
            <Text className="text-lg leading-7 font-semibold">
              {contact.company}
            </Text>
          )}
          <Text
            className={cn(
              "text-lg leading-7",
              !contact.company && "font-semibold",
            )}
          >
            {contact.name}
          </Text>
        </>
      )}
      <ContactLink href={`mailto:${contact.email}`} text={contact.email} />
      <ContactLink href={`tel:${contact.phone}`} text={contact.phone} />
      <Text className="text-lg leading-7">{contact.address}</Text>
    </View>
  );
}
