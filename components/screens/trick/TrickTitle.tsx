import { Text } from "~/components/ui/Text";
import { cn } from "~/lib/utils";

export const TrickTitle = ({ children }: { children: string }) => (
  <Text
    role="heading"
    aria-level={1}
    className={cn(
      "tracking-tight text-ink font-bold",
      children.length > 30
        ? "text-[27px] leading-[30px]"
        : "text-[31px] leading-[34px]",
    )}
  >
    {/* "40–50" stays on one line. */}
    {children.replace(/(\d)–(\d)/g, "$1\u2060–\u2060$2")}
  </Text>
);
