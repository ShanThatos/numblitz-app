import { messageFor } from "~/api/tournaments";
import { Problem } from "~/components/screens/tournament/Problem";
import { ComeIntoView } from "~/components/ui/motion";

/** Why nothing was made. The page may have moved down to the list by then. */
export const Failure = ({ error }: { error: Error | null }) =>
  error && (
    <ComeIntoView>
      <Problem>{messageFor(error)}</Problem>
    </ComeIntoView>
  );
