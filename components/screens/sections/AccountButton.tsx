import { IconButton } from "~/components/ui/IconButton";
import { ACCOUNT } from "~/lib/account";
import { useRouter } from "expo-router";
import { UserRound } from "lucide-react-native";

/** In the corner of every section. */
export const AccountButton = ({
  color,
  className,
}: {
  color?: string;
  className?: string;
}) => {
  const router = useRouter();
  return (
    <IconButton
      icon={UserRound}
      label="Account"
      color={color}
      className={className}
      onPress={() => {
        router.navigate(ACCOUNT);
      }}
    />
  );
};
