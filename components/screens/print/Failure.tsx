import { messageFor } from "~/api/tournaments";
import { Problem } from "~/components/screens/tournament/Problem";
import { ComeIntoView } from "~/components/ui/motion";

export const Failure = ({ error }: { error: Error | null }) =>
  error && (
    <ComeIntoView>
      <Problem>{messageFor(error)}</Problem>
    </ComeIntoView>
  );
