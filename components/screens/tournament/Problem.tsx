import { Text } from "~/components/ui/Text";

export const Problem = ({ children }: { children: string }) =>
  children ? (
    <Text role="alert" className="font-semibold">
      {children}
    </Text>
  ) : null;
