import { IconButton } from "~/components/ui/IconButton";
import { ACCOUNT } from "~/lib/account";
import { useRouter } from "expo-router";
import { UserRound } from "lucide-react-native";

export const AccountButton = ({
  iconClassName,
  className,
}: {
  iconClassName?: string;
  className?: string;
}) => {
  const router = useRouter();
  return (
    <IconButton
      icon={UserRound}
      label="Account"
      iconClassName={iconClassName}
      className={className}
      onPress={() => {
        router.navigate(ACCOUNT);
      }}
    />
  );
};
