import { useEffect } from "react";
import { useHandOver } from "~/api/handOver";
import { forgetOldScores } from "~/lib/quiz/pendingScore";

export function HandOverScores() {
  useHandOver();
  useEffect(() => void forgetOldScores(), []);
  return null;
}
